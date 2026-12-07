/**
 * The words in the about panel, for the owner to edit. They say what the
 * game is, never what it means. The version comes from package.json.
 */
export const ABOUT: { title: string; body: string[]; credits: string[] } = {
  title: 'The Flower Shop',
  body: [
    'A small, short game about a flower seller who comes to town.',
    'It takes about ten minutes. There is nothing to win.',
  ],
  credits: [
    'Art generated with Gemini.',
    'Built with Claude.',
  ],
};
