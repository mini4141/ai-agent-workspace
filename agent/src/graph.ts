/** A tiny LangGraph-style state graph: named nodes, plain edges and conditional edges. */
export const END = "__end__";

type Node<S> = (state: S) => Promise<Partial<S>>;
type Router<S> = (state: S) => string;

export class StateGraph<S extends object> {
  private nodes = new Map<string, Node<S>>();
  private edges = new Map<string, string | Router<S>>();

  addNode(name: string, fn: Node<S>) {
    this.nodes.set(name, fn);
    return this;
  }
  addEdge(from: string, to: string) {
    this.edges.set(from, to);
    return this;
  }
  addConditionalEdges(from: string, router: Router<S>) {
    this.edges.set(from, router);
    return this;
  }

  /** Runs from `start`, yielding the node name and state after every step. */
  async *stream(start: string, state: S, maxSteps = 8): AsyncGenerator<{ node: string; state: S }> {
    let current = start;
    for (let i = 0; i < maxSteps && current !== END; i++) {
      state = { ...state, ...(await this.nodes.get(current)!(state)) };
      yield { node: current, state };
      const edge = this.edges.get(current);
      current = typeof edge === "function" ? edge(state) : (edge ?? END);
    }
  }
}
