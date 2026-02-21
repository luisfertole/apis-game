// ─── app.component.ts ────────────────────────────────────────────────────────

import { CommonModule } from '@angular/common';
import { Component, computed, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';

import { FreeToGameService, CategoryQueryParams, ApiPlatform, ApiSortBy } from './services/free-to-game.service';
import { Game, CategoryOption } from './models/game';

type LoadState = 'idle' | 'loading' | 'success' | 'error';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
  <div class="shell">

    <!-- ── HEADER ────────────────────────────────────────────────────── -->
    <header class="top">
      <div class="brand">
        <div class="logo">FTG</div>
        <div class="title">
          <h1>Free-to-Play Finder</h1>
          <p>Explora <span class="mono">{{ endpointPreview() }}</span></p>
        </div>
      </div>

      <div class="controls card">

        <div class="control-group">
          <label class="lbl" for="catSelect">Categoría</label>
          <select id="catSelect" class="input" [(ngModel)]="selectedCategory">
            <option value="" disabled>Selecciona una categoría…</option>
            <option *ngFor="let cat of categories" [value]="cat.value">{{ cat.label }}</option>
          </select>
        </div>

        <div class="row-filters">
          <div class="control-group half">
            <label class="lbl" for="platSelect">Plataforma</label>
            <select id="platSelect" class="input" [(ngModel)]="selectedPlatform">
              <option value="">Todas</option>
              <option value="pc">PC (Windows)</option>
              <option value="browser">Web Browser</option>
            </select>
          </div>
          <div class="control-group half">
            <label class="lbl" for="sortSelect">Ordenar por</label>
            <select id="sortSelect" class="input" [(ngModel)]="selectedSort">
              <option value="">Sin orden</option>
              <option value="release-date">Fecha de lanzamiento</option>
              <option value="alphabetical">Orden alfabético</option>
              <option value="relevance">Relevancia</option>
            </select>
          </div>
        </div>

        <div class="row">
          <button class="btn full" (click)="load()" [disabled]="state() === 'loading' || !selectedCategory">
            <span *ngIf="state() !== 'loading'">&#128269; Buscar juegos</span>
            <span *ngIf="state() === 'loading'" class="spinner" aria-label="cargando"></span>
          </button>
        </div>

        <div class="hint" *ngIf="state() === 'success'">
          <span class="badge-count">{{ games().length }} juegos encontrados</span>
          <span class="badge-cat">{{ ftg.getCategoryLabel(selectedCategory) }}</span>
          <span class="badge-cat" *ngIf="selectedPlatform">{{ selectedPlatform }}</span>
        </div>
      </div>
    </header>

    <!-- ── MAIN ──────────────────────────────────────────────────────── -->
    <main>

      <!-- IDLE -->
      <section class="card hero" *ngIf="state() === 'idle'">
        <h2>Elige una categoría &#10024;</h2>
        <p>Selecciona una etiqueta del desplegable y pulsa <b>Buscar juegos</b>.</p>
        <div class="mini">
          <div class="pill">44 categorías</div>
          <div class="pill">Filtro por plataforma</div>
          <div class="pill">Ordenación</div>
          <div class="pill">JSON sin procesar</div>
        </div>
      </section>

      <!-- ERROR -->
      <section class="card hero error-card" *ngIf="state() === 'error'">
        <h2>Algo salió mal &#128064;</h2>
        <p class="muted">{{ errorMsg() }}</p>
        <button class="btn ghost small" style="margin-top:10px" (click)="load()">Reintentar</button>
      </section>

      <!-- SUCCESS -->
      <div *ngIf="state() === 'success'" class="success-layout">

        <!-- Columna izquierda: grid de tarjetas -->
        <div class="games-col">
          <div class="game-grid">
            <div
              class="card game-card"
              *ngFor="let g of games()"
              [class.selected]="selectedGame()?.id === g.id"
              (click)="selectGame(g)">
              <div class="thumb-wrap">
                <img [src]="g.thumbnail" [alt]="g.title" loading="lazy" />
              </div>
              <div class="game-content">
                <h3 class="game-title">{{ g.title }}</h3>
                <div class="chips">
                  <span class="chip">{{ g.genre }}</span>
                  <span class="chip platform">{{ g.platform }}</span>
                  <span class="chip date">{{ g.release_date }}</span>
                </div>
                <p class="desc">{{ g.short_description }}</p>
                <div class="card-footer">
                  <span class="muted dev">{{ g.developer }}</span>
                  <a class="btn ghost small" [href]="g.game_url" target="_blank" rel="noreferrer">
                    Jugar gratis &#8599;
                  </a>
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- Columna derecha: JSON sin procesar (sticky) -->
        <aside class="json-col">

          <!-- Con juego seleccionado -->
          <section class="card raw" *ngIf="selectedGame()">
            <div class="raw-top">
              <h3>JSON sin procesar</h3>
              <button class="btn tiny ghost" (click)="copySelectedJson()">Copiar</button>
            </div>
            <div class="raw-endpoint mono muted">GET /api/games/{{ selectedGame()?.id }}</div>
            <pre class="json-viewer" [innerHTML]="highlightedJson()"></pre>
          </section>

          <!-- Sin selección -->
          <section class="card raw no-selection" *ngIf="!selectedGame()">
            <div class="raw-top">
              <h3>JSON sin procesar</h3>
            </div>
            <div class="no-sel-body">
              <span class="no-sel-icon">{{ '{ }' }}</span>
              <p class="muted">Haz clic en cualquier tarjeta para inspeccionar su JSON</p>
            </div>
          </section>

        </aside>
      </div>

    </main>

    <!-- ── FOOTER ─────────────────────────────────────────────────────── -->
    <footer class="foot">
      <span class="muted">Angular · Signals · FreeToGame API</span>
      <span class="mono">{{ endpointPreview() }}</span>
    </footer>

  </div>
  `,
  styles: [`
    :host {
      --bg:        #0e0f14;
      --card:      rgba(255,255,255,.04);
      --line:      rgba(255,255,255,.09);
      --text:      #f0f0f0;
      --muted:     rgba(255,255,255,.45);
      --accent:    #5560ff;
      --shadow:    0 4px 24px rgba(0,0,0,.45);
      --chip-bg:   rgba(0,0,0,.22);
      --radius:    18px;
      --json-key:  #79c0ff;
      --json-str:  #a5d6ff;
      --json-num:  #f2cc60;
      --json-bool: #ff7b72;
      --json-null: #8b949e;
      --json-pun:  rgba(255,255,255,.55);

      font-family: system-ui, sans-serif;
      color: var(--text);
      background: var(--bg);
    }

    .shell {
      max-width: 1440px;
      margin: 0 auto;
      padding: 28px 18px 40px;
    }

    /* ── Header ── */
    .top {
      display: grid;
      grid-template-columns: 1.3fr 1fr;
      gap: 18px;
      align-items: start;
    }
    @media (max-width: 860px) { .top { grid-template-columns: 1fr; } }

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
    .controls { padding: 16px; display: flex; flex-direction: column; gap: 12px; }
    .control-group { display: flex; flex-direction: column; gap: 6px; }
    .lbl { color: var(--muted); font-size: 12px; }
    .row-filters { display: flex; gap: 10px; }
    .half { flex: 1; }
    .row  { display: flex; gap: 10px; }

    .input {
      width: 100%; box-sizing: border-box;
      padding: 10px 12px;
      border-radius: 14px;
      border: 1px solid var(--line);
      background: rgba(0,0,0,.30);
      color: var(--text);
      outline: none; font-size: 14px;
      appearance: none; cursor: pointer;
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
      padding: 10px 16px; border-radius: 14px;
      cursor: pointer;
      transition: transform .07s ease, background .15s ease;
      display: inline-flex; align-items: center;
      justify-content: center; gap: 8px;
      text-decoration: none; font-size: 14px; white-space: nowrap;
    }
    .btn.full { width: 100%; box-sizing: border-box; }
    .btn:hover:not(:disabled) { transform: translateY(-1px); background: rgba(255,255,255,.16); }
    .btn:disabled { opacity: .45; cursor: not-allowed; }
    .btn.ghost { background: transparent; }
    .btn.small { padding: 7px 12px; font-size: 12px; border-radius: 12px; }
    .btn.tiny  { padding: 6px 10px;  font-size: 12px; border-radius: 10px; }

    .spinner {
      width: 16px; height: 16px; border-radius: 999px;
      border: 2px solid rgba(255,255,255,.2);
      border-top-color: #fff;
      animation: spin .75s linear infinite;
    }
    @keyframes spin { to { transform: rotate(360deg); } }

    /* ── Badges ── */
    .hint { display: flex; gap: 6px; flex-wrap: wrap; }
    .badge-count, .badge-cat {
      display: inline-block; padding: 4px 10px;
      border-radius: 999px; font-size: 12px;
    }
    .badge-count {
      background: rgba(85,96,255,.18);
      border: 1px solid rgba(85,96,255,.35);
      color: rgba(180,185,255,.9);
    }
    .badge-cat {
      background: rgba(66,245,141,.10);
      border: 1px solid rgba(66,245,141,.25);
      color: rgba(150,255,200,.9);
    }

    /* ── Hero ── */
    .hero { padding: 22px; margin-top: 18px; }
    .hero h2 { margin: 0 0 8px; }
    .hero p  { margin: 0; color: var(--muted); line-height: 1.5; }
    .error-card { border-color: rgba(255,85,113,.3); }
    .mini { display: flex; gap: 8px; flex-wrap: wrap; margin-top: 14px; }
    .pill {
      padding: 6px 10px; border-radius: 999px;
      border: 1px solid var(--line); background: var(--chip-bg);
      font-size: 12px; color: var(--muted);
    }

    /* ── Success layout: tarjetas + JSON sidebar ── */
    .success-layout {
      margin-top: 18px;
      display: grid;
      grid-template-columns: 1fr 380px;
      gap: 18px;
      align-items: start;
    }
    @media (max-width: 1100px) {
      .success-layout { grid-template-columns: 1fr; }
      .json-col { position: static; }
    }

    .json-col {
      position: sticky;
      top: 18px;
    }

    /* ── Game grid ── */
    .game-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(260px, 1fr));
      gap: 14px;
    }

    /* ── Game card ── */
    .game-card {
      display: flex; flex-direction: column;
      overflow: hidden; cursor: pointer;
      transition: transform .12s ease, box-shadow .12s ease, border-color .15s ease;
    }
    .game-card:hover {
      transform: translateY(-3px);
      box-shadow: 0 8px 32px rgba(0,0,0,.55);
    }
    .game-card.selected {
      border-color: rgba(85,96,255,.75);
      box-shadow: 0 0 0 2px rgba(85,96,255,.3), 0 8px 32px rgba(0,0,0,.55);
    }

    .thumb-wrap {
      width: 100%; aspect-ratio: 16/9;
      overflow: hidden; background: rgba(0,0,0,.30);
    }
    .thumb-wrap img {
      width: 100%; height: 100%;
      object-fit: cover; display: block;
      transition: transform .25s ease;
    }
    .game-card:hover .thumb-wrap img { transform: scale(1.04); }

    .game-content {
      padding: 14px; flex: 1;
      display: flex; flex-direction: column; gap: 10px;
    }
    .game-title { margin: 0; font-size: 15px; font-weight: 700; line-height: 1.2; }

    .chips { display: flex; gap: 6px; flex-wrap: wrap; }
    .chip {
      padding: 4px 10px; border-radius: 999px;
      border: 1px solid var(--line); background: var(--chip-bg);
      font-size: 11px; color: var(--muted);
    }
    .chip.platform { border-color: rgba(85,96,255,.3);  color: rgba(160,165,255,.9); }
    .chip.date     { border-color: rgba(66,245,141,.2); color: rgba(150,255,200,.8); }

    .desc {
      margin: 0; font-size: 13px; color: var(--muted);
      line-height: 1.45; flex: 1;
      display: -webkit-box;
      -webkit-line-clamp: 3;
      -webkit-box-orient: vertical;
      overflow: hidden;
    }

    .card-footer {
      display: flex; justify-content: space-between;
      align-items: center; gap: 8px;
    }
    .dev { font-size: 11px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }

    /* ── JSON Panel ── */
    .raw { padding: 16px; }
    .raw-top {
      display: flex; justify-content: space-between;
      align-items: center; gap: 10px;
    }
    .raw-top h3 { margin: 0; font-size: 14px; font-weight: 600; }

    .raw-endpoint {
      margin-top: 6px; font-size: 11px; color: var(--muted);
    }

    /* JSON con syntax highlight */
    .json-viewer {
      margin: 12px 0 0;
      padding: 14px;
      border-radius: 14px;
      border: 1px solid var(--line);
      background: rgba(0,0,0,.35);
      overflow: auto;
      max-height: 560px;
      font-family: ui-monospace, Menlo, Consolas, monospace;
      font-size: 12px;
      line-height: 1.55;
      white-space: pre;
    }

    /* Estado sin selección */
    .no-selection { padding: 16px; }
    .no-sel-body {
      display: flex; flex-direction: column;
      align-items: center; justify-content: center;
      padding: 32px 16px; gap: 12px; text-align: center;
    }
    .no-sel-icon {
      font-size: 32px;
      font-family: ui-monospace, monospace;
      color: rgba(255,255,255,.15);
      line-height: 1;
    }
    .no-sel-body p { margin: 0; font-size: 13px; line-height: 1.5; }

    /* ── Footer ── */
    .foot {
      margin-top: 24px; padding: 12px 14px;
      border-top: 1px solid var(--line);
      color: var(--muted); font-size: 12px;
      display: flex; gap: 12px; flex-wrap: wrap;
      align-items: center; justify-content: center;
    }

    /* ── Utils ── */
    .mono  { font-family: ui-monospace, Menlo, Consolas, monospace; font-size: 12px; }
    .muted { color: var(--muted); }
  `]
})
export class AppComponent implements OnInit {

  readonly categories: CategoryOption[] = this.ftg.getCategoryOptions();

  selectedCategory = 'shooter';
  selectedPlatform: ApiPlatform | '' = '';
  selectedSort:     ApiSortBy   | '' = '';

  // ── Signals ──────────────────────────────────────────────────────────────
  state        = signal<LoadState>('idle');
  games        = signal<Game[]>([]);
  errorMsg     = signal<string>('');
  selectedGame = signal<Game | null>(null);

  // ── Computed ──────────────────────────────────────────────────────────────
  endpointPreview = computed(() => {
    let url = `https://www.freetogame.com/api/games?category=${this.selectedCategory || '…'}`;
    if (this.selectedPlatform) url += `&platform=${this.selectedPlatform}`;
    if (this.selectedSort)     url += `&sort-by=${this.selectedSort}`;
    return url;
  });

  highlightedJson = computed<SafeHtml>(() => {
    const g = this.selectedGame();
    if (!g) return '';
    const raw = JSON.stringify(g, null, 2);
    return this.sanitizer.bypassSecurityTrustHtml(this.colorizeJson(raw));
  });

  constructor(public ftg: FreeToGameService, private sanitizer: DomSanitizer) {}

  ngOnInit(): void { this.load(); }

  // ── Carga ─────────────────────────────────────────────────────────────────
  load(): void {
    if (this.state() === 'loading') return;
    if (!this.selectedCategory) return;

    this.state.set('loading');
    this.errorMsg.set('');
    this.games.set([]);
    this.selectedGame.set(null);

    const query: CategoryQueryParams = {
      category: this.selectedCategory,
      ...(this.selectedPlatform && { platform: this.selectedPlatform }),
      ...(this.selectedSort     && { sortBy:   this.selectedSort }),
    };

    this.ftg.getByCategory(query).subscribe({
      next: (list) => {
        this.games.set(list);
        this.state.set('success');
        if (list.length) this.selectedGame.set(list[0]);
      },
      error: (err: Error) => {
        this.errorMsg.set(err.message);
        this.state.set('error');
      }
    });
  }

  selectGame(g: Game): void {
    this.selectedGame.set(g);
  }

  async copySelectedJson(): Promise<void> {
    const g = this.selectedGame();
    if (!g) return;
    try {
      await navigator.clipboard.writeText(JSON.stringify(g, null, 2));
    } catch { /* ignorar */ }
  }

  // ── Syntax highlighter ────────────────────────────────────────────────────
  private colorizeJson(json: string): string {
    const esc = (s: string) =>
      s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

    return esc(json).replace(
      /("(?:\\u[0-9a-fA-F]{4}|\\[^u]|[^\\"])*"(\s*):?)|(\b(?:true|false|null)\b)|(-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?)|([{}[\],:])/g,
      (match) => {
        // Clave: string seguido de ":"
        if (/^"/.test(match) && match.trimEnd().endsWith(':')) {
          const colon = match.slice(match.lastIndexOf(':'));
          const key   = match.slice(0, match.lastIndexOf(':'));
          return `<span style="color:#79c0ff">${key}</span><span style="color:rgba(255,255,255,.55)">${colon}</span>`;
        }
        if (/^"/.test(match))           return `<span style="color:#a5d6ff">${match}</span>`;
        if (match === 'true' || match === 'false')
                                        return `<span style="color:#ff7b72">${match}</span>`;
        if (match === 'null')           return `<span style="color:#8b949e">${match}</span>`;
        if (/^-?[0-9]/.test(match))    return `<span style="color:#f2cc60">${match}</span>`;
        return `<span style="color:rgba(255,255,255,.55)">${match}</span>`;
      }
    );
  }
}