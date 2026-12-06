/**
 * DEVELOPMENT ONLY: `?debug` in the address draws the hand-authored map data
 * over the scenes and logs the sound layers. Always false in the built site,
 * where the code it guards is removed.
 */
export const DEBUG = import.meta.env.DEV && typeof location !== 'undefined' && new URLSearchParams(location.search).has('debug');
