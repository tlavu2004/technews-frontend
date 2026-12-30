import { arrayOf, decodeTaxonomy } from '../../domain';

export const minimumTagLength = 2;
export const decodeTaxonomyList = arrayOf(decodeTaxonomy);
export const taxonomyName = (value: string) => value.normalize('NFC').trim().replace(/\s+/gu, ' ');
export const taxonomyKey = (value: string) => taxonomyName(value).toLowerCase().normalize('NFC');
export const taxonomySearchKey = (value: string) => taxonomyKey(value).normalize('NFD').replace(/\p{M}/gu, '').replace(/đ/g, 'd');

export function rankTaxonomy<T extends { name: string; publicPostCount?: number; _id?: string }>(items: readonly T[], input: string) {
    const query = taxonomyKey(input);
    const foldedQuery = taxonomySearchKey(input);
    const rank = (name: string) => {
        const key = taxonomyKey(name);
        if (!query || key === query) return 0;
        if (key.startsWith(query)) return 1;
        if (key.includes(query)) return 2;
        const folded = taxonomySearchKey(name);
        if (folded === foldedQuery) return 3;
        if (folded.startsWith(foldedQuery)) return 4;
        return folded.includes(foldedQuery) ? 5 : 6;
    };
    return items.map(item => ({ item, rank: rank(item.name) })).filter(entry => entry.rank < 6)
        .sort((a, b) => a.rank - b.rank ||
            (b.item.publicPostCount ?? 0) - (a.item.publicPostCount ?? 0) ||
            a.item.name.localeCompare(b.item.name) || (a.item._id ?? '').localeCompare(b.item._id ?? ''))
        .map(entry => entry.item);
}
