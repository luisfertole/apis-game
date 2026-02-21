// ─── app.component.ts ────────────────────────────────────────────────────────

import { CommonModule, JsonPipe } from '@angular/common';
import { Component, computed, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { FreeToGameService } from './services/free-to-game.service';
import { Game, CATEGORY_OPTIONS, CategoryOption } from './models/game';

type LoadState = 'idle' | 'loading' | 'success' | 'error';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [CommonModule, FormsModule, JsonPipe],
  template: `
  <div class="shell">

    <!-- ── HEADER ────────────────────────────────────────────────────── -->
    <header class="top">
      <div class="brand">
        <div class="logo">FTG</div>
        <div class="title">
          <h1>Free-to-Play Finder</h1>
          <p>Consume <span class="mono">GET /api/games?category=&#123;tag&#125;</span> y muestra los juegos por categoría.</p>
        </div>
      </div>

      <div class="controls card">
        <label class="lbl" for="catSelect">Categoría</label>
        <div class="row">
          <select id="catSelect" class="input" [(ngModel)]="selectedCategory">
            <option value="" disabled>Selecciona una categoría…</option>
            <option *ngFor="let cat of categories" [value]="cat.value">
              {{ cat.label }}
            </option>
          </select>
          <button
            class="btn"
            (click)="load()"
            [disabled]="state() === 'loading' || !selectedCategory">
            <span *ngIf="state() !== 'loading'">Buscar</span>
            <span *ngIf="state() === 'loading'" class="spinner" aria-label="cargando"></span>
          </button>
        </div>

        <div class="hint" *ngIf="state() === 'success'">
          <span class="badge-count">{{ games().length }} juegos encontrados</span>
        </div>
      </div>
    </header>

    <!-- ── MAIN ──────────────────────────────────────────────────────── -->
    <main>

      <!-- IDLE -->
      <section class="card hero" *ngIf="state() === 'idle'">
        <h2>Elige una categoría ✨</h2>
        <p>Selecciona una etiqueta del desplegable y pulsa <b>Buscar</b>. Se consultará la API pública de FreeToGame y verás las tarjetas de cada juego.</p>
        <div class="mini">
          <div class="pill">Standalone component</div>
          <div class="pill">Signals</div>
          <div class="pill">HttpClient</div>
          <div class="pill">44 categorías</div>
        </div>
      </section>

      <!-- ERROR -->
      <section class="card hero error-card" *ngIf="state() === 'error'">
        <h2>Algo salió mal 👀</h2>
        <p class="muted">{{ errorMsg() }}</p>
        <p class="muted">Prueba con otra categoría o revisa tu conexión.</p>
      </section>

      <!-- SUCCESS: juegos + JSON raw -->
      <div *ngIf="state() === 'success'">

        <!-- Grid de tarjetas -->
        <div class="game-grid">
          <div class="card game-card" *ngFor="let g of games()">
            <div class="thumb-wrap">
              <img [src]="g.thumbnail" [alt]="g.title" loading="lazy" />
            </div>

            <div class="game-content">
              <h3 class="game-title">{{ g.title }}</h3>

              <div class="chips">
                <span class="chip">{{ g.genre }}</span>
                <span class="chip platform">{{ g.platform }}</span>
              </div>

              <p class="desc">{{ g.short_description }}</p>

              <a class="btn ghost small" [href]="g.game_url" target="_blank" rel="noreferrer">
                Jugar gratis ↗
              </a>
            </div>
          </div>
        </div>

        <!-- Raw JSON section -->
        <section class="card raw">
          <div class="raw-top">
            <h3>Raw JSON — respuesta completa de la API</h3>
            <div class="raw-actions">
              <span class="mono muted">{{ endpointPreview() }}</span>
              <button class="btn tiny ghost" (click)="copyJson()">Copiar</button>
            </div>
          </div>
          <pre>{{ games() | json }}</pre>
        </section>

      </div>
    </main>

    <!-- ── FOOTER ─────────────────────────────────────────────────────── -->
    <footer class="foot">
      <span class="muted">Angular · HttpClient · FreeToGame API</span>
      <span class="mono">{{ endpointPreview() }}</span>
    </footer>

  </div>
  `,
  styles: [`
    /* ── CSS custom properties (dark theme) ── */
    :host {
      --bg:      #0e0f14;
      --card:    rgba(255,255,255,.04);
      --line:    rgba(255,255,255,.09);
      --text:    #f0f0f0;
      --muted:   rgba(255,255,255,.45);
      --accent:  #5560ff;
      --green:   #42f58d;
      --shadow:  0 4px 24px rgba(0,0,0,.45);
      --chip-bg: rgba(0,0,0,.22);
      --radius:  18px;
      font-family: system-ui, sans-serif;
      color: var(--text);
      background: var(--bg);
    }

    /* ── Layout ── */
    .shell {
      max-width: 1200px;
      margin: 0 auto;
      padding: 28px 18px 40px;
    }

    .top {
      display: grid;
      grid-template-columns: 1.3fr 1fr;
      gap: 18px;
      align-items: start;
    }
    @media (max-width: 860px) { .top { grid-template-columns: 1fr; } }

    /* ── Brand ── */
    .brand { display: flex; gap: 14px; align-items: center; }
    .logo {
      width: 52px; height: 52px; border-radius: 16px; flex-shrink: 0;
      background: linear-gradient(135deg, #5560ff 0%, #00ffae 100%);
      display: grid; place-items: center;
      font-weight: 800; font-size: 13px; letter-spacing: .5px;
      box-shadow: var(--shadow);
    }
    .title h1 { margin: 0; font-size: 22px; }
    .title p  { margin: 4px 0 0; color: var(--muted); font-size: 13px; }

    /* ── Card base ── */
    .card {
      background: var(--card);
      border: 1px solid var(--line);
      border-radius: var(--radius);
      box-shadow: var(--shadow);
      backdrop-filter: blur(10px);
    }

    /* ── Controls ── */
    .controls { padding: 16px; }
    .lbl { display: block; color: var(--muted); font-size: 12px; margin-bottom: 6px; }
    .row { display: flex; gap: 10px; }

    .input {
      flex: 1;
      padding: 10px 12px;
      border-radius: 14px;
      border: 1px solid var(--line);
      background: rgba(0,0,0,.30);
      color: var(--text);
      outline: none;
      font-size: 14px;
      appearance: none;
      cursor: pointer;
    }
    .input:focus {
      border-color: rgba(85,96,255,.65);
      box-shadow: 0 0 0 3px rgba(85,96,255,.15);
    }
    option { background: #1a1b22; color: var(--text); }

    /* ── Buttons ── */
    .btn {
      border: 1px solid rgba(255,255,255,.16);
      background: rgba(255,255,255,.10);
      color: var(--text);
      padding: 10px 16px;
      border-radius: 14px;
      cursor: pointer;
      transition: transform .07s ease, background .15s ease;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 8px;
      text-decoration: none;
      font-size: 14px;
      white-space: nowrap;
    }
    .btn:hover:not(:disabled) {
      transform: translateY(-1px);
      background: rgba(255,255,255,.16);
    }
    .btn:disabled { opacity: .45; cursor: not-allowed; }
    .btn.ghost  { background: transparent; }
    .btn.small  { padding: 7px 12px; font-size: 12px; border-radius: 12px; }
    .btn.tiny   { padding: 6px 10px; font-size: 12px; border-radius: 10px; }

    .spinner {
      width: 16px; height: 16px; border-radius: 999px;
      border: 2px solid rgba(255,255,255,.2);
      border-top-color: #fff;
      animation: spin .75s linear infinite;
    }
    @keyframes spin { to { transform: rotate(360deg); } }

    /* ── Hint / badge count ── */
    .hint { margin-top: 10px; }
    .badge-count {
      display: inline-block;
      padding: 4px 10px;
      border-radius: 999px;
      background: rgba(85,96,255,.18);
      border: 1px solid rgba(85,96,255,.35);
      font-size: 12px;
      color: rgba(180,185,255,.9);
    }

    /* ── Hero / idle / error ── */
    .hero { padding: 22px; margin-top: 18px; }
    .hero h2 { margin: 0 0 8px; }
    .hero p  { margin: 0; color: var(--muted); line-height: 1.5; }
    .error-card { border-color: rgba(255,85,113,.3); }

    .mini { display: flex; gap: 8px; flex-wrap: wrap; margin-top: 14px; }
    .pill {
      padding: 6px 10px;
      border-radius: 999px;
      border: 1px solid var(--line);
      background: var(--chip-bg);
      font-size: 12px;
      color: var(--muted);
    }

    /* ── Game grid ── */
    .game-grid {
      margin-top: 18px;
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
      gap: 16px;
    }

    /* ── Game card ── */
    .game-card {
      display: flex;
      flex-direction: column;
      overflow: hidden;
      transition: transform .12s ease, box-shadow .12s ease;
    }
    .game-card:hover {
      transform: translateY(-3px);
      box-shadow: 0 8px 32px rgba(0,0,0,.55);
    }

    .thumb-wrap {
      width: 100%;
      aspect-ratio: 16/9;
      overflow: hidden;
      background: rgba(0,0,0,.30);
    }
    .thumb-wrap img {
      width: 100%;
      height: 100%;
      object-fit: cover;
      display: block;
      transition: transform .25s ease;
    }
    .game-card:hover .thumb-wrap img { transform: scale(1.04); }

    .game-content { padding: 14px; flex: 1; display: flex; flex-direction: column; gap: 10px; }

    .game-title {
      margin: 0;
      font-size: 16px;
      font-weight: 700;
      line-height: 1.2;
    }

    .chips { display: flex; gap: 6px; flex-wrap: wrap; }
    .chip {
      padding: 4px 10px;
      border-radius: 999px;
      border: 1px solid var(--line);
      background: var(--chip-bg);
      font-size: 11px;
      color: var(--muted);
    }
    .chip.platform { border-color: rgba(85,96,255,.3); color: rgba(160,165,255,.9); }

    .desc {
      margin: 0;
      font-size: 13px;
      color: var(--muted);
      line-height: 1.45;
      flex: 1;
      display: -webkit-box;
      -webkit-line-clamp: 3;
      -webkit-box-orient: vertical;
      overflow: hidden;
    }

    /* ── Raw JSON ── */
    .raw { margin-top: 24px; padding: 16px; }
    .raw-top {
      display: flex;
      justify-content: space-between;
      align-items: center;
      flex-wrap: wrap;
      gap: 10px;
    }
    .raw-top h3 { margin: 0; font-size: 14px; }
    .raw-actions { display: flex; gap: 10px; align-items: center; }

    pre {
      margin: 12px 0 0;
      padding: 14px;
      border-radius: 14px;
      border: 1px solid var(--line);
      background: rgba(0,0,0,.28);
      overflow: auto;
      max-height: 480px;
      color: rgba(255,255,255,.82);
      font-size: 11.5px;
      line-height: 1.4;
    }

    /* ── Footer ── */
    .foot {
      margin-top: 24px;
      padding: 12px 14px;
      border-top: 1px solid var(--line);
      color: var(--muted);
      font-size: 12px;
      display: flex;
      gap: 12px;
      flex-wrap: wrap;
      align-items: center;
      justify-content: center;
    }

    /* ── Utilities ── */
    .mono  { font-family: ui-monospace, Menlo, Consolas, monospace; font-size: 12px; }
    .muted { color: var(--muted); }
  `]
})
export class AppComponent implements OnInit {

  // ── Data ──────────────────────────────────────────────────────────────────
  readonly categories: CategoryOption[] = CATEGORY_OPTIONS;
  selectedCategory = 'shooter'; // pre-selected default

  // ── State signals ─────────────────────────────────────────────────────────
  state    = signal<LoadState>('idle');
  games    = signal<Game[]>([]);
  errorMsg = signal<string>('');

  // ── Computed ──────────────────────────────────────────────────────────────
  endpointPreview = computed(() =>
    `https://www.freetogame.com/api/games?category=${this.selectedCategory || '…'}`
  );

  constructor(private ftg: FreeToGameService) {}

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    if (this.state() === 'loading') return; // guard against double clicks
    if (!this.selectedCategory) return;

    this.state.set('loading');
    this.errorMsg.set('');
    this.games.set([]);

    this.ftg.getGamesByCategory(this.selectedCategory).subscribe({
      next: (list) => {
        this.games.set(list);
        this.state.set('success');
      },
      error: (err: Error) => {
        this.errorMsg.set(err.message);
        this.state.set('error');
      }
    });
  }

  async copyJson(): Promise<void> {
    const list = this.games();
    if (!list.length) return;
    try {
      await navigator.clipboard.writeText(JSON.stringify(list, null, 2));
    } catch {
      // Clipboard bloqueado — ignorar silenciosamente
    }
  }
}