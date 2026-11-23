using System;
using System.Collections.Generic;
using System.Linq;
using System.Net;
using System.Net.NetworkInformation;
using System.Net.Sockets;
using System.Runtime.InteropServices;
using System.Threading.Tasks;

internal static class SubnetScan
{
    private const uint NoArpReply = 67;
    private const int ParallelRequests = 12;

    private static int Main(string[] args)
    {
        IPAddress network;
        if (args.Length != 1 || !IPAddress.TryParse(args[0], out network) ||
            network.AddressFamily != AddressFamily.InterNetwork || network.GetAddressBytes()[3] != 0 ||
            args[0] != network.ToString()) return 2;

        try
        {
            byte[] networkBytes = network.GetAddressBytes();
            Adapter[] adapters = ConnectedAdapters().ToArray();
            Adapter adapter = adapters.Where(item => Covers(item, networkBytes))
                .OrderByDescending(item => BitCount(item.Mask)).FirstOrDefault();
            if (adapter == null) return 3;

            HashSet<IPAddress> local = new HashSet<IPAddress>(adapters.Select(item => item.Address));
            HashSet<IPAddress> gateways = new HashSet<IPAddress>(adapters.SelectMany(item => item.Gateways));
            uint source = BitConverter.ToUInt32(adapter.Address.GetAddressBytes(), 0);

            WriteRow(network, "reserved", "network");
            WriteRow(AddressAt(networkBytes, 255), "reserved", "broadcast");
            Parallel.For(1, 255, new ParallelOptions { MaxDegreeOfParallelism = ParallelRequests }, suffix =>
            {
                IPAddress ip = AddressAt(networkBytes, suffix);
                if (local.Contains(ip)) WriteRow(ip, "reserved", "local");
                else if (gateways.Contains(ip)) WriteRow(ip, "reserved", "gateway");
                else Resolve(ip, source);
            });

            if (!ConnectedAdapters().Any(item => item.Id == adapter.Id && item.Address.Equals(adapter.Address) && Covers(item, networkBytes)))
                return 4;
            return 0;
        }
        catch (Exception error)
        {
            Console.Error.WriteLine(error);
            return 1;
        }
    }

    private static IEnumerable<Adapter> ConnectedAdapters()
    {
        foreach (NetworkInterface networkInterface in NetworkInterface.GetAllNetworkInterfaces())
        {
            if (networkInterface.OperationalStatus != OperationalStatus.Up ||
                networkInterface.NetworkInterfaceType == NetworkInterfaceType.Loopback) continue;

            IPInterfaceProperties properties = networkInterface.GetIPProperties();
            IPAddress[] gateways = properties.GatewayAddresses.Select(item => item.Address)
                .Where(address => address.AddressFamily == AddressFamily.InterNetwork).ToArray();
            foreach (UnicastIPAddressInformation item in properties.UnicastAddresses)
            {
                if (item.Address.AddressFamily != AddressFamily.InterNetwork || item.IPv4Mask == null) continue;
                yield return new Adapter
                {
                    Id = networkInterface.Id, Address = item.Address, Mask = item.IPv4Mask.GetAddressBytes(), Gateways = gateways
                };
            }
        }
    }

    private static bool Covers(Adapter adapter, byte[] network)
    {
        if (adapter.Mask[3] != 0) return false;
        byte[] address = adapter.Address.GetAddressBytes();
        for (int index = 0; index < network.Length; index++)
            if ((adapter.Mask[index] & address[index]) != (adapter.Mask[index] & network[index])) return false;
        return true;
    }

    private static int BitCount(byte[] mask)
    {
        int width = 0;
        foreach (byte part in mask)
            for (int bit = 0; bit < 8; bit++) width += (part >> bit) & 1;
        return width;
    }

    private static IPAddress AddressAt(byte[] network, int suffix)
    {
        return new IPAddress(new byte[] { network[0], network[1], network[2], (byte)suffix });
    }

    private static void Resolve(IPAddress ip, uint source)
    {
        byte[] physicalAddress = new byte[8];
        uint length = (uint)physicalAddress.Length;
        // SendARP expects the IPv4 bytes in network order in memory.
        uint destination = BitConverter.ToUInt32(ip.GetAddressBytes(), 0);
        uint result = SendARP(destination, source, physicalAddress, ref length);
        if (result == 0 && length == 6 && physicalAddress.Take((int)length).Any(value => value != 0))
            WriteRow(ip, "occupied", BitConverter.ToString(physicalAddress, 0, (int)length));
        else if (result == NoArpReply)
            WriteRow(ip, "candidate", "no-reply");
        else
            WriteRow(ip, "unknown", "probe-error");
    }

    private static void WriteRow(IPAddress ip, string status, string detail)
    {
        Console.WriteLine("{0}\t{1}\t{2}", ip, status, detail);
    }

    private sealed class Adapter
    {
        internal string Id;
        internal IPAddress Address;
        internal byte[] Mask;
        internal IPAddress[] Gateways;
    }

    [DllImport("iphlpapi.dll", ExactSpelling = true)]
    private static extern uint SendARP(uint destination, uint source, [Out] byte[] physicalAddress, ref uint length);
}
