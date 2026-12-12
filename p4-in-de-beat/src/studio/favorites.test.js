import { describe, it, expect } from 'vitest';
import { toggleFav, recentProjects } from './favorites.js';

describe('navigateur', () => {
  it('ajoute puis retire un favori', () => {
    expect(toggleFav([], 'inst:piano')).toEqual(['inst:piano']);
    expect(toggleFav(['inst:piano', 'drum:kick'], 'inst:piano')).toEqual(['drum:kick']);
  });
  it('projets récents : sans le projet ouvert, les plus récents d’abord', () => {
    const idx = [{ id: 'a', updatedAt: 1 }, { id: 'b', updatedAt: 5 }, { id: 'c', updatedAt: 3 }];
    expect(recentProjects(idx, 'b').map((e) => e.id)).toEqual(['c', 'a']);
    expect(recentProjects(idx, 'z', 2).map((e) => e.id)).toEqual(['b', 'c']);
  });
});
