/**
 * The words in the about panel, for the owner to edit. They say what the
 * game is, never what it means. The version comes from package.json.
 */
export const ABOUT: { title: string; body: string[]; link: { text: string; href: string }; credits: string[] } = {
  title: 'The Flower Shop',
  body: [
    'A small, short game about a flower seller who comes to town.',
  ],
  link: { text: 'About the project on abluestar.com', href: 'https://blog.abluestar.com/projects/flower-shop-game/' },
  credits: [
    'Created by Steven Smethurst.',
    'Art generated with Gemini.',
    'Built with Claude.',
  ],
};
