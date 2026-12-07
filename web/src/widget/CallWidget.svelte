<svelte:options customElement="call-widget" />

<script lang="ts">
  // WebRTC call panel: signalling over /signal, the second peer in a room makes the offer.
  let { room = "demo" }: { room?: string } = $props();

  let status = $state("idle");
  let localVideo: HTMLVideoElement;
  let remoteVideo: HTMLVideoElement;
  let socket: WebSocket | undefined;
  let peer: RTCPeerConnection | undefined;
  let queue: Promise<void> = Promise.resolve();

  const send = (msg: object) => socket?.send(JSON.stringify(msg));

  async function handle(msg: any) {
    if (!peer) return;
    if (msg.type === "joined" && msg.initiator) {
      peer.createDataChannel("hello");
      await peer.setLocalDescription(await peer.createOffer());
      send({ type: "offer", sdp: peer.localDescription });
    } else if (msg.type === "offer") {
      await peer.setRemoteDescription(msg.sdp);
      await peer.setLocalDescription(await peer.createAnswer());
      send({ type: "answer", sdp: peer.localDescription });
    } else if (msg.type === "answer") {
      await peer.setRemoteDescription(msg.sdp);
    } else if (msg.type === "ice") {
      await peer.addIceCandidate(msg.candidate);
    } else if (msg.type === "full") {
      status = "room full";
    } else if (msg.type === "peer-left") {
      status = "peer left";
    }
  }

  async function join() {
    status = "joining";
    let media: MediaStream | undefined;
    try {
      media = await navigator.mediaDevices.getUserMedia({ audio: true, video: true });
      localVideo.srcObject = media;
    } catch {
      media = undefined; // no camera: the call still connects over a data channel
    }
    peer = new RTCPeerConnection();
    media?.getTracks().forEach((track) => peer!.addTrack(track, media!));
    peer.ontrack = (e) => (remoteVideo.srcObject = e.streams[0]);
    peer.onicecandidate = (e) => e.candidate && send({ type: "ice", candidate: e.candidate });
    peer.onconnectionstatechange = () => (status = peer!.connectionState);

    const scheme = location.protocol === "https:" ? "wss" : "ws";
    socket = new WebSocket(`${scheme}://${location.host}/signal?room=${encodeURIComponent(room)}`);
    socket.onmessage = (e) => {
      queue = queue.then(() => handle(JSON.parse(e.data)));
    };
  }

  function leave() {
    peer?.close();
    socket?.close();
    peer = socket = undefined;
    status = "idle";
  }
</script>

<div class="panel">
  <div class="videos">
    <video bind:this={localVideo} autoplay muted playsinline></video>
    <video bind:this={remoteVideo} autoplay playsinline></video>
  </div>
  <p>Room <code>{room}</code>: <strong data-testid="call-state">{status}</strong></p>
  <button data-testid="join" onclick={join} disabled={status !== "idle"}>Join call</button>
  <button onclick={leave} disabled={status === "idle"}>Leave</button>
</div>

<style>
  .panel { font-family: system-ui, sans-serif; font-size: 14px; }
  .videos { display: flex; gap: 8px; }
  video { width: 48%; background: #1c2430; border-radius: 6px; aspect-ratio: 4 / 3; }
  button { padding: 6px 12px; border: 0; border-radius: 6px; background: #2b59ff; color: #fff; cursor: pointer; }
  button:disabled { opacity: 0.5; }
</style>
