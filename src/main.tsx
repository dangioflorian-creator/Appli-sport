import { render } from 'preact';
import { registerSW } from 'virtual:pwa-register';
import { App } from './ui/App';
import { boot } from './ui/state';
import './ui/styles.css';

registerSW({ immediate: true });
boot().finally(() => render(<App />, document.getElementById('app')!));
