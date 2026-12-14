import { Component, type ReactNode } from 'react'

export class Boundary extends Component<{ children: ReactNode; home: () => void }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  render() {
    if (!this.state.failed) return this.props.children
    return (
      <section className="desk pane" role="alert">
        <h2>此功能暂时无法打开</h2>
        <p>可以重试，或返回首页使用其他工具。</p>
        <div className="row">
          <button onClick={() => this.setState({ failed: false })}>重试</button>
          <button onClick={this.props.home}>返回首页</button>
        </div>
      </section>
    )
  }
}
