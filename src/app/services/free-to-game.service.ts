// ─── services/free-to-game.service.ts ────────────────────────────────────────

import { Injectable } from '@angular/core';
import { HttpClient, HttpErrorResponse, HttpParams } from '@angular/common/http';
import { Observable, throwError } from 'rxjs';
import { catchError, map } from 'rxjs/operators';
import { Game, CategoryOption, CATEGORY_OPTIONS } from '../models/game';

// ── Tipos auxiliares ──────────────────────────────────────────────────────────

/** Slugs válidos derivados de CATEGORY_OPTIONS */
export type CategorySlug = typeof CATEGORY_OPTIONS[number]['value'];

/** Plataformas aceptadas por la API */
export type ApiPlatform = 'pc' | 'browser';

/** Criterios de ordenación aceptados por la API */
export type ApiSortBy = 'release-date' | 'alphabetical' | 'relevance';

/**
 * Parámetros completos para el endpoint GET /api/games?category={category}
 * con filtros opcionales de plataforma y ordenación.
 */
export interface CategoryQueryParams {
  /** Slug de categoría, p. ej. 'shooter', 'mmorpg', 'battle-royale' */
  category: CategorySlug | string;
  /** (Opcional) Filtra por plataforma */
  platform?: ApiPlatform;
  /** (Opcional) Ordena los resultados */
  sortBy?: ApiSortBy;
}

// ── Servicio ──────────────────────────────────────────────────────────────────

@Injectable({ providedIn: 'root' })
export class FreeToGameService {

  private readonly BASE = '/api';

  /** Conjunto de slugs válidos para validación rápida */
  private readonly validSlugs = new Set(CATEGORY_OPTIONS.map(c => c.value));

  constructor(private http: HttpClient) {}

  // ── Métodos privados ────────────────────────────────────────────────────────

  /**
   * Convierte un HttpErrorResponse en un Observable de error con mensaje legible.
   * Centraliza el manejo de errores HTTP para todos los métodos públicos.
   */
  private handleError(err: HttpErrorResponse): Observable<never> {
    const msg =
      err.status === 0   ? 'Sin conexión o CORS bloqueado por el navegador.' :
      err.status === 404 ? 'Recurso no encontrado en la API (404).' :
      err.status === 422 ? 'Parámetro no válido para la API (422).' :
      err.status >= 500  ? `Error interno del servidor (${err.status}).` :
      err.message        ? err.message :
                           'Error desconocido al consultar la API.';

    return throwError(() => new Error(msg));
  }

  /**
   * Valida y normaliza un slug de categoría.
   * Emite una advertencia en consola si no está en CATEGORY_OPTIONS,
   * pero no bloquea la llamada (la API podría aceptar slugs nuevos).
   */
  private normalizeSlug(raw: string): string | null {
    const slug = raw?.trim().toLowerCase();
    if (!slug) return null;

    if (!this.validSlugs.has(slug)) {
      console.warn(
        `[FreeToGameService] El slug "${slug}" no está en CATEGORY_OPTIONS. ` +
        `Puede que la API lo rechace con 422.`
      );
    }

    return slug;
  }

  // ── Métodos públicos ────────────────────────────────────────────────────────

  /**
   * **Método principal** — GET /api/games?category={category}[&platform=...][&sort-by=...]
   *
   * Recupera todos los juegos de una categoría con filtros opcionales.
   * El resto de métodos públicos son wrappers semánticos sobre éste.
   *
   * @param query  Objeto con `category` (obligatorio), `platform` y `sortBy` (opcionales).
   *
   * @example
   * // Solo categoría
   * this.ftg.getByCategory({ category: 'shooter' }).subscribe(...)
   *
   * @example
   * // Con plataforma y orden
   * this.ftg.getByCategory({ category: 'mmorpg', platform: 'pc', sortBy: 'release-date' }).subscribe(...)
   */
  getByCategory(query: CategoryQueryParams): Observable<Game[]> {
    const slug = this.normalizeSlug(query.category);

    if (!slug) {
      return throwError(() => new Error('La categoría no puede estar vacía.'));
    }

    let params = new HttpParams().set('category', slug);

    if (query.platform) {
      params = params.set('platform', query.platform);
    }
    if (query.sortBy) {
      params = params.set('sort-by', query.sortBy);
    }

    return this.http
      .get<Game[]>(`${this.BASE}/games`, { params })
      .pipe(
        // Protege contra respuestas null/undefined de la API
        map(res => (Array.isArray(res) ? res : [])),
        catchError((err: HttpErrorResponse) => this.handleError(err))
      );
  }

  /**
   * GET /api/games?category={category}
   *
   * Versión simplificada: solo filtra por categoría, sin parámetros adicionales.
   *
   * @param category  Slug de categoría, p. ej. `'shooter'`, `'battle-royale'`.
   *
   * @example
   * this.ftg.getGamesByCategory('mmorpg').subscribe(games => console.log(games));
   */
  getGamesByCategory(category: string): Observable<Game[]> {
    return this.getByCategory({ category });
  }

  /**
   * GET /api/games?category={category}&platform={platform}
   *
   * Filtra los juegos de una categoría por plataforma.
   *
   * @param category  Slug de categoría.
   * @param platform  `'pc'` (Windows) o `'browser'` (Web Browser).
   *
   * @example
   * this.ftg.getByCategoryAndPlatform('strategy', 'browser').subscribe(...)
   */
  getByCategoryAndPlatform(
    category: string,
    platform: ApiPlatform
  ): Observable<Game[]> {
    return this.getByCategory({ category, platform });
  }

  /**
   * GET /api/games?category={category}&sort-by={sortBy}
   *
   * Devuelve los juegos de una categoría ordenados por el criterio indicado.
   *
   * @param category  Slug de categoría.
   * @param sortBy    `'release-date'` | `'alphabetical'` | `'relevance'`
   *
   * @example
   * this.ftg.getByCategorySorted('action', 'alphabetical').subscribe(...)
   */
  getByCategorySorted(
    category: string,
    sortBy: ApiSortBy
  ): Observable<Game[]> {
    return this.getByCategory({ category, sortBy });
  }

  /**
   * GET /api/games?category={category}&platform={platform}&sort-by={sortBy}
   *
   * Combina los tres filtros disponibles en un solo método explícito.
   *
   * @param category  Slug de categoría.
   * @param platform  Plataforma.
   * @param sortBy    Criterio de orden.
   *
   * @example
   * this.ftg.getByCategoryPlatformAndSort('fantasy', 'pc', 'release-date').subscribe(...)
   */
  getByCategoryPlatformAndSort(
    category: string,
    platform: ApiPlatform,
    sortBy: ApiSortBy
  ): Observable<Game[]> {
    return this.getByCategory({ category, platform, sortBy });
  }

  // ── Utilidades de categoría ─────────────────────────────────────────────────

  /**
   * Devuelve la etiqueta legible en español de un slug.
   * Si el slug no existe en CATEGORY_OPTIONS, retorna el propio slug.
   *
   * @example
   * this.ftg.getCategoryLabel('battle-royale') // → 'Battle Royale'
   * this.ftg.getCategoryLabel('open-world')    // → 'Mundo abierto'
   */
  getCategoryLabel(slug: string): string {
    return CATEGORY_OPTIONS.find(c => c.value === slug)?.label ?? slug;
  }

  /**
   * Devuelve el array completo de 44 categorías con `label` y `value`.
   * Útil para poblar `<select>` o listas de filtros sin importar la constante directamente.
   *
   * @example
   * this.categories = this.ftg.getCategoryOptions();
   */
  getCategoryOptions(): CategoryOption[] {
    return CATEGORY_OPTIONS;
  }

  /**
   * Comprueba si un slug es válido según CATEGORY_OPTIONS.
   *
   * @example
   * this.ftg.isValidCategory('shooter')      // → true
   * this.ftg.isValidCategory('desconocido')  // → false
   */
  isValidCategory(slug: string): boolean {
    return this.validSlugs.has(slug?.trim().toLowerCase());
  }
}