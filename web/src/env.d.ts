declare module "*.svelte";

declare namespace JSX {
  interface IntrinsicElements {
    "call-widget": { room?: string };
  }
}
