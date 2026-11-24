import type { ClientMessage, ServerMessage } from './types';

type Listener = (msg: ServerMessage) => void;

export function getTournamentWsUrl(): string | null {
  const fromEnv = import.meta.env.VITE_TOURNAMENT_WS as string | undefined;
  if (fromEnv && fromEnv.trim()) return fromEnv.trim();
  return null;
}

export class TournamentWsClient {
  private ws: WebSocket | null = null;
  private listeners = new Set<Listener>();
  private url: string;

  constructor(url: string) {
    this.url = url;
  }

  onMessage(listener: Listener): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  connect(): Promise<void> {
    return new Promise((resolve, reject) => {
      try {
        const ws = new WebSocket(this.url);
        this.ws = ws;
        const timer = window.setTimeout(() => {
          ws.close();
          reject(new Error('Turniiriserver ei vasta'));
        }, 4000);

        ws.onopen = () => {
          window.clearTimeout(timer);
          resolve();
        };
        ws.onerror = () => {
          window.clearTimeout(timer);
          reject(new Error('Turniiriühendus ebaõnnestus'));
        };
        ws.onmessage = (ev) => {
          try {
            const data = JSON.parse(String(ev.data)) as ServerMessage;
            for (const listener of this.listeners) listener(data);
          } catch {
            // Ignore malformed.
          }
        };
        ws.onclose = () => {
          this.ws = null;
        };
      } catch (err) {
        reject(err instanceof Error ? err : new Error('WS viga'));
      }
    });
  }

  send(msg: ClientMessage): void {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(msg));
    }
  }

  dispose(): void {
    this.listeners.clear();
    this.ws?.close();
    this.ws = null;
  }
}
