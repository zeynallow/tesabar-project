export const styles = `
:host { all: initial; }
* { box-sizing: border-box; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; }

.overlay {
    position: fixed; inset: 0; z-index: 2147483647;
    background: rgba(15, 23, 42, 0.72);
    display: flex; align-items: center; justify-content: center;
    padding: 16px; backdrop-filter: blur(4px);
    animation: tb-fade 200ms ease-out;
}

.modal {
    background: #0f172a; color: #f8fafc;
    border: 1px solid rgba(255,255,255,0.08);
    border-radius: 16px; padding: 24px;
    max-width: 440px; width: 100%;
    box-shadow: 0 20px 60px rgba(0,0,0,0.6);
    text-align: center;
    animation: tb-pop 220ms ease-out;
}

.close {
    position: absolute; top: 12px; right: 12px;
    width: 28px; height: 28px; border-radius: 50%;
    border: none; background: rgba(255,255,255,0.08);
    color: #cbd5e1; cursor: pointer; font-size: 16px;
    display: flex; align-items: center; justify-content: center;
}
.close:hover { background: rgba(255,255,255,0.14); }

.modal-wrap { position: relative; }

.title { font-size: 20px; font-weight: 600; margin: 0 0 4px; letter-spacing: -0.01em; }
.subtitle { font-size: 13px; color: #94a3b8; margin: 0 0 18px; line-height: 1.5; }

.wheel-wrap {
    position: relative; width: 280px; height: 280px;
    margin: 0 auto 18px;
}
.wheel-svg { width: 100%; height: 100%; transition: transform 4s cubic-bezier(0.17, 0.67, 0.21, 0.99); }
.pointer {
    position: absolute; top: -2px; left: 50%; transform: translateX(-50%);
    width: 0; height: 0;
    border-left: 10px solid transparent;
    border-right: 10px solid transparent;
    border-top: 16px solid #f8fafc;
    filter: drop-shadow(0 2px 4px rgba(0,0,0,0.4));
}
.hub {
    position: absolute; top: 50%; left: 50%;
    width: 36px; height: 36px; margin: -18px 0 0 -18px;
    background: #0f172a; border: 3px solid #f8fafc;
    border-radius: 50%;
}

.btn {
    appearance: none; border: none; cursor: pointer;
    background: #6366f1; color: white;
    padding: 10px 22px; border-radius: 10px;
    font-size: 14px; font-weight: 600;
    transition: opacity 150ms, transform 80ms;
}
.btn:hover { opacity: 0.92; }
.btn:active { transform: translateY(1px); }
.btn:disabled { opacity: 0.5; cursor: not-allowed; }

.result {
    margin-top: 14px; padding: 14px;
    border-radius: 10px; background: rgba(99, 102, 241, 0.12);
    border: 1px solid rgba(99, 102, 241, 0.3);
}
.result.lose { background: rgba(148, 163, 184, 0.08); border-color: rgba(148, 163, 184, 0.2); }
.result-label { font-size: 16px; font-weight: 600; margin: 0 0 6px; }
.result-detail { font-size: 13px; color: #cbd5e1; margin: 0 0 10px; }

.code {
    display: inline-flex; align-items: center; gap: 8px;
    padding: 8px 14px; border-radius: 8px;
    background: rgba(255,255,255,0.06);
    border: 1px dashed rgba(255,255,255,0.2);
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    font-size: 14px; letter-spacing: 0.04em;
}
.copy {
    appearance: none; border: none; cursor: pointer;
    background: transparent; color: #818cf8;
    font-size: 12px; padding: 4px 6px; border-radius: 4px;
}
.copy:hover { background: rgba(255,255,255,0.06); }

.scratch-wrap {
    position: relative; margin: 0 auto 18px;
    border-radius: 14px; overflow: hidden;
    box-shadow: 0 10px 30px rgba(0,0,0,0.35);
    user-select: none; -webkit-user-select: none; touch-action: none;
}
.scratch-prize {
    position: absolute; inset: 0;
    display: flex; align-items: center; justify-content: center;
    text-align: center; padding: 16px;
}
.scratch-prize-label {
    font-size: 22px; font-weight: 700; color: #fff;
    letter-spacing: -0.01em; text-shadow: 0 1px 2px rgba(0,0,0,0.25);
}
.scratch-canvas {
    position: absolute; inset: 0;
    cursor: grab; display: block;
}
.scratch-canvas:active { cursor: grabbing; }
.scratch-hint {
    margin: 0 0 14px; font-size: 12px; color: #94a3b8;
}

.claim-form { margin-top: 16px; text-align: left; }
.claim-label {
    margin: 0 0 8px; font-size: 12px; color: #94a3b8;
}
.claim-row { display: flex; gap: 6px; }
.claim-input {
    flex: 1; appearance: none; outline: none;
    background: rgba(255,255,255,0.06);
    border: 1px solid rgba(255,255,255,0.12);
    color: #f8fafc; font-size: 13px;
    padding: 8px 10px; border-radius: 8px;
}
.claim-input:focus { border-color: rgba(129,140,248,0.6); }
.claim-input:disabled { opacity: 0.6; }
.claim-btn {
    appearance: none; border: none; cursor: pointer;
    background: #6366f1; color: #fff;
    font-size: 13px; font-weight: 500;
    padding: 8px 14px; border-radius: 8px;
}
.claim-btn:hover { background: #4f46e5; }
.claim-btn:disabled { opacity: 0.6; cursor: default; }
.claim-status {
    margin: 8px 0 0; font-size: 12px; color: #94a3b8;
    min-height: 16px;
}
.claim-status.claim-ok { color: #34d399; }
.claim-status.claim-error { color: #f87171; }

@keyframes tb-fade { from { opacity: 0 } to { opacity: 1 } }
@keyframes tb-pop {
    from { transform: scale(0.92); opacity: 0 }
    to { transform: scale(1); opacity: 1 }
}
`;
