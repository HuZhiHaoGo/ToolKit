using System;
using System.Collections.Concurrent;
using System.ComponentModel;
using System.Diagnostics;
using System.Globalization;
using System.Runtime.InteropServices;
using System.Threading;

internal static class AutoClicker
{
    private const uint StartMessage = 0x8001;
    private const uint QuitMessage = 0x0012;
    private const uint TimerMessage = 0x0113;
    private const int MouseMove = 0x0200;
    private const int LeftButtonDown = 0x0201;
    private const int RightButtonDown = 0x0204;
    private const int MiddleButtonDown = 0x0207;
    private const int ExtraButtonDown = 0x020B;
    private const int KeyDown = 0x0100;
    private const int KeyUp = 0x0101;
    private const int SystemKeyDown = 0x0104;
    private const int SystemKeyUp = 0x0105;
    private const int ControlKey = 0x11;
    private const int LeftControlKey = 0xA2;
    private const int RightControlKey = 0xA3;
    private const int LeftControl = 1;
    private const int RightControl = 2;
    private const int KeyExtended = 0x01;
    private const int MouseInjected = 0x01;
    private const int KeyInjected = 0x10;
    private const int MouseTolerance = 50;
    private const uint ControlReleaseCheckMilliseconds = 50;
    private const uint Move = 0x0001;
    private const uint LeftDown = 0x0002;
    private const uint LeftUp = 0x0004;
    private const uint VirtualDesktop = 0x4000;
    private const uint Absolute = 0x8000;

    private static readonly ConcurrentQueue<string> Commands = new ConcurrentQueue<string>();
    private static readonly HookCallback MouseCallback = OnMouse;
    private static readonly HookCallback KeyboardCallback = OnKeyboard;
    private static readonly Stopwatch Clock = Stopwatch.StartNew();
    private static UIntPtr timer;
    private static int intervalMilliseconds;
    private static long nextClickAt;
    private static int heldControls;
    private static bool checkingControlRelease;
    private static Point target;
    private static Point mouseOrigin;
    private static bool firstClickFinished;
    private static bool interrupted;

    private static int Main()
    {
        IntPtr mouseHook = IntPtr.Zero;
        IntPtr keyboardHook = IntPtr.Zero;

        try
        {
            // Use physical coordinates even on screens with different scale factors.
            if (!SetProcessDpiAwarenessContext(new IntPtr(-4))) ThrowWin32Error();

            IntPtr module = GetModuleHandle(null);
            mouseHook = SetWindowsHookEx(14, MouseCallback, module, 0);
            if (mouseHook == IntPtr.Zero) ThrowWin32Error();
            keyboardHook = SetWindowsHookEx(13, KeyboardCallback, module, 0);
            if (keyboardHook == IntPtr.Zero) ThrowWin32Error();

            Message message;
            uint threadId = GetCurrentThreadId();
            PeekMessage(out message, IntPtr.Zero, 0, 0, 0);
            new Thread(() => ReadCommands(threadId)) { IsBackground = true }.Start();
            Console.WriteLine("ready");

            int result;
            while ((result = GetMessage(out message, IntPtr.Zero, 0, 0)) > 0)
            {
                if (interrupted) break;

                if (message.Id == StartMessage) StartClicking();
                if (message.Id == TimerMessage && timer != UIntPtr.Zero && message.WParam == timer) RunDueClick();
            }

            if (result < 0) ThrowWin32Error();
            if (interrupted) Console.WriteLine("manual-input");
            return 0;
        }
        catch (Exception error)
        {
            Console.Error.WriteLine(error);
            return 1;
        }
        finally
        {
            StopTimer();
            if (keyboardHook != IntPtr.Zero) UnhookWindowsHookEx(keyboardHook);
            if (mouseHook != IntPtr.Zero) UnhookWindowsHookEx(mouseHook);
        }
    }

    private static void ReadCommands(uint threadId)
    {
        try
        {
            string line;
            while ((line = Console.ReadLine()) != null)
            {
                Commands.Enqueue(line);
                if (!PostThreadMessage(threadId, StartMessage, UIntPtr.Zero, IntPtr.Zero)) return;
            }
        }
        finally
        {
            PostThreadMessage(threadId, QuitMessage, UIntPtr.Zero, IntPtr.Zero);
        }
    }

    private static void StartClicking()
    {
        string command;
        if (!Commands.TryDequeue(out command) || intervalMilliseconds != 0) return;

        string[] args = command.Split(' ');
        int seconds;
        Point position;
        if (args.Length != 3 || !ParseInt(args[0], out seconds) || seconds < 1 || seconds > int.MaxValue / 1000 ||
            !ParseInt(args[1], out position.X) || !ParseInt(args[2], out position.Y))
        {
            Console.WriteLine("invalid-settings");
            return;
        }

        MouseInput movement;
        if (!TryGetMovement(position, out movement))
        {
            Console.WriteLine("invalid-position");
            return;
        }

        target = position;
        intervalMilliseconds = seconds * 1000;
        firstClickFinished = false;
        heldControls = ReadHeldControls();
        checkingControlRelease = false;
        if (heldControls == 0 && !ScheduleNextClick()) return;
        Console.WriteLine("started");
    }

    private static bool ParseInt(string value, out int result)
    {
        return int.TryParse(value, NumberStyles.AllowLeadingSign, CultureInfo.InvariantCulture, out result);
    }

    private static bool ScheduleNextClick()
    {
        nextClickAt = Clock.ElapsedMilliseconds + intervalMilliseconds;
        return StartTimer((uint)intervalMilliseconds);
    }

    private static bool StartTimer(uint delay)
    {
        timer = SetTimer(IntPtr.Zero, UIntPtr.Zero, delay, IntPtr.Zero);
        if (timer != UIntPtr.Zero) return true;

        StopClicking("timer-failed");
        return false;
    }

    private static void RunDueClick()
    {
        StopTimer();
        if (PauseForSystemControl()) return;

        long remaining = nextClickAt - Clock.ElapsedMilliseconds;
        // Windows can still deliver a queued timer message after it was cancelled.
        if (remaining > 0)
        {
            StartTimer((uint)remaining);
            return;
        }

        Click();
        if (intervalMilliseconds != 0 && heldControls == 0 && !interrupted && timer == UIntPtr.Zero)
            ScheduleNextClick();
    }

    private static void Click()
    {
        MouseInput movement;
        if (!TryGetMovement(target, out movement))
        {
            StopClicking("invalid-position");
            return;
        }

        // Submit the move and both button transitions as one input sequence.
        Input[] sequence = {
            new Input { Mouse = movement },
            new Input { Mouse = new MouseInput { Flags = LeftDown } },
            new Input { Mouse = new MouseInput { Flags = LeftUp } }
        };
        int inputSize = Marshal.SizeOf(typeof(Input));
        uint sent = SendInput((uint)sequence.Length, sequence, inputSize);
        if (sent == sequence.Length)
        {
            mouseOrigin = target;
            firstClickFinished = true;
            Console.WriteLine(string.Format(CultureInfo.InvariantCulture, "clicked {0} {1} {2}",
                DateTimeOffset.UtcNow.ToUnixTimeMilliseconds(), target.X, target.Y));
            return;
        }

        if (sent == 2) SendInput(1, new[] { sequence[2] }, inputSize);
        StopClicking("click-failed");
    }

    private static bool TryGetMovement(Point position, out MouseInput movement)
    {
        movement = new MouseInput();
        if (MonitorFromPoint(position, 0) == IntPtr.Zero) return false;

        Rectangle bounds = new Rectangle
        {
            Left = int.MaxValue, Top = int.MaxValue, Right = int.MinValue, Bottom = int.MinValue
        };
        bool enumerated = EnumDisplayMonitors(IntPtr.Zero, IntPtr.Zero,
            (IntPtr monitor, IntPtr dc, ref Rectangle rect, IntPtr data) =>
            {
                bounds.Left = Math.Min(bounds.Left, rect.Left);
                bounds.Top = Math.Min(bounds.Top, rect.Top);
                bounds.Right = Math.Max(bounds.Right, rect.Right);
                bounds.Bottom = Math.Max(bounds.Bottom, rect.Bottom);
                return true;
            }, IntPtr.Zero);
        if (!enumerated || !TryNormalize(position.X, bounds.Left, bounds.Right - bounds.Left, out movement.X) ||
            !TryNormalize(position.Y, bounds.Top, bounds.Bottom - bounds.Top, out movement.Y)) return false;

        movement.Flags = Move | VirtualDesktop | Absolute;
        return true;
    }

    private static bool TryNormalize(int coordinate, int origin, int length, out int normalized)
    {
        long offset = (long)coordinate - origin;
        normalized = 0;
        if (offset < 0 || offset >= length) return false;

        // Aim at the center of the pixel and verify that it is representable.
        normalized = (int)((offset * 65536 + 32768) / length);
        return (long)normalized * length / 65536 == offset;
    }

    private static IntPtr OnMouse(int code, IntPtr message, IntPtr data)
    {
        // MSLLHOOKSTRUCT flags follow POINT and mouseData.
        if (code == 0 && intervalMilliseconds != 0 && firstClickFinished &&
            (Marshal.ReadInt32(data, 12) & MouseInjected) == 0)
        {
            switch (message.ToInt32())
            {
                case MouseMove:
                    if (IsOutsideTolerance(Marshal.ReadInt32(data, 0), Marshal.ReadInt32(data, 4)) && !PauseForSystemControl())
                        Interrupt();
                    break;
                case LeftButtonDown:
                case RightButtonDown:
                case MiddleButtonDown:
                case ExtraButtonDown:
                    if (!PauseForSystemControl()) Interrupt();
                    break;
            }
        }

        return CallNextHookEx(IntPtr.Zero, code, message, data);
    }

    private static bool IsOutsideTolerance(int x, int y)
    {
        long dx = Math.Abs((long)x - mouseOrigin.X);
        long dy = Math.Abs((long)y - mouseOrigin.Y);
        return dx > MouseTolerance || dy > MouseTolerance || dx * dx + dy * dy > MouseTolerance * MouseTolerance;
    }

    private static IntPtr OnKeyboard(int code, IntPtr message, IntPtr data)
    {
        // KBDLLHOOKSTRUCT flags follow vkCode and scanCode.
        if (code == 0 && intervalMilliseconds != 0)
        {
            HandleKey(message.ToInt32(), Marshal.ReadInt32(data, 0), Marshal.ReadInt32(data, 8));
        }

        return CallNextHookEx(IntPtr.Zero, code, message, data);
    }

    private static void HandleKey(int message, int key, int flags)
    {
        bool pressed = message == KeyDown || message == SystemKeyDown;
        if (key == ControlKey) key = (flags & KeyExtended) != 0 ? RightControlKey : LeftControlKey;
        if (key != LeftControlKey && key != RightControlKey)
        {
            if (pressed && (flags & KeyInjected) == 0) Interrupt();
            return;
        }

        int control = key == LeftControlKey ? LeftControl : RightControl;
        if (pressed)
        {
            // Ctrl can be synthesized by Windows or by keyboard remapping software.
            checkingControlRelease = false;
            heldControls |= control;
            StopTimer();
        }
        else if ((message == KeyUp || message == SystemKeyUp) && ((heldControls & control) != 0 || checkingControlRelease))
        {
            heldControls &= ~control;
            if (heldControls == 0 && !interrupted) ResumeAfterControl();
        }
    }

    private static int ReadHeldControls()
    {
        return (GetAsyncKeyState(LeftControlKey) < 0 ? LeftControl : 0) |
            (GetAsyncKeyState(RightControlKey) < 0 ? RightControl : 0);
    }

    private static bool PauseForSystemControl()
    {
        if (heldControls != 0) return true;

        // Check outside the keyboard callback, where the key state can already reflect the event.
        if (ReadHeldControls() != 0)
        {
            if (!checkingControlRelease || timer == UIntPtr.Zero)
            {
                checkingControlRelease = true;
                StopTimer();
                StartTimer(ControlReleaseCheckMilliseconds);
            }
            return true;
        }

        if (!checkingControlRelease) return false;
        ResumeAfterControl();
        return true;
    }

    private static void ResumeAfterControl()
    {
        checkingControlRelease = false;
        StopTimer();
        Point cursor;
        if (GetPhysicalCursorPos(out cursor)) mouseOrigin = cursor;
        ScheduleNextClick();
    }

    private static void Interrupt()
    {
        if (interrupted) return;
        interrupted = true;
        PostQuitMessage(0);
    }

    private static void StopClicking(string reason)
    {
        StopTimer();
        intervalMilliseconds = 0;
        Console.WriteLine(reason);
    }

    private static void StopTimer()
    {
        if (timer == UIntPtr.Zero) return;
        KillTimer(IntPtr.Zero, timer);
        timer = UIntPtr.Zero;
    }

    private static void ThrowWin32Error()
    {
        throw new Win32Exception(Marshal.GetLastWin32Error());
    }

    [StructLayout(LayoutKind.Sequential)]
    private struct Point
    {
        internal int X, Y;
    }

    [StructLayout(LayoutKind.Sequential)]
    private struct Rectangle
    {
        internal int Left, Top, Right, Bottom;
    }

    [StructLayout(LayoutKind.Sequential)]
    private struct MouseInput
    {
        internal int X, Y;
        internal uint MouseData, Flags, Time;
        internal UIntPtr ExtraInfo;
    }

    [StructLayout(LayoutKind.Sequential)]
    private struct Input
    {
        internal uint Type; // INPUT_MOUSE = 0. MOUSEINPUT is the largest member of the union.
        internal MouseInput Mouse;
    }

    [StructLayout(LayoutKind.Sequential)]
    private struct Message
    {
        internal IntPtr Window;
        internal uint Id;
        internal UIntPtr WParam;
        internal IntPtr LParam;
        internal uint Time;
        internal Point Position;
        internal uint Private;
    }

    private delegate IntPtr HookCallback(int code, IntPtr message, IntPtr data);
    private delegate bool MonitorCallback(IntPtr monitor, IntPtr dc, ref Rectangle bounds, IntPtr data);

    [DllImport("kernel32.dll", CharSet = CharSet.Unicode)]
    private static extern IntPtr GetModuleHandle(string name);
    [DllImport("kernel32.dll")]
    private static extern uint GetCurrentThreadId();
    [DllImport("user32.dll", SetLastError = true)]
    private static extern bool SetProcessDpiAwarenessContext(IntPtr value);
    [DllImport("user32.dll", SetLastError = true)]
    private static extern IntPtr SetWindowsHookEx(int kind, HookCallback callback, IntPtr module, uint threadId);
    [DllImport("user32.dll")]
    private static extern bool UnhookWindowsHookEx(IntPtr hook);
    [DllImport("user32.dll")]
    private static extern IntPtr CallNextHookEx(IntPtr hook, int code, IntPtr message, IntPtr data);
    [DllImport("user32.dll", SetLastError = true)]
    private static extern int GetMessage(out Message message, IntPtr window, uint min, uint max);
    [DllImport("user32.dll")]
    private static extern bool PeekMessage(out Message message, IntPtr window, uint min, uint max, uint remove);
    [DllImport("user32.dll")]
    private static extern bool PostThreadMessage(uint threadId, uint message, UIntPtr wParam, IntPtr lParam);
    [DllImport("user32.dll")]
    private static extern void PostQuitMessage(int code);
    [DllImport("user32.dll", SetLastError = true)]
    private static extern UIntPtr SetTimer(IntPtr window, UIntPtr id, uint milliseconds, IntPtr callback);
    [DllImport("user32.dll")]
    private static extern bool KillTimer(IntPtr window, UIntPtr id);
    [DllImport("user32.dll")]
    private static extern short GetAsyncKeyState(int key);
    [DllImport("user32.dll")]
    private static extern bool GetPhysicalCursorPos(out Point position);
    [DllImport("user32.dll")]
    private static extern IntPtr MonitorFromPoint(Point position, uint flags);
    [DllImport("user32.dll")]
    private static extern bool EnumDisplayMonitors(IntPtr dc, IntPtr clip, MonitorCallback callback, IntPtr data);
    [DllImport("user32.dll", SetLastError = true)]
    private static extern uint SendInput(uint count, Input[] inputs, int inputSize);
}
