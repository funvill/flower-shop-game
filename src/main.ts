import './style.css';

import { createGame } from './game/game';

const app = document.querySelector<HTMLDivElement>('#app');
if (app) {
  app.innerHTML = `<div id="game"></div>`;
  createGame('game');
}
