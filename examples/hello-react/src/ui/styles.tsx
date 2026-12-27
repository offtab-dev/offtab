import './index.css';

const URL_OF_STYLES = new URL(/* @vite-ignore */ 'index.css', import.meta.url).href;

/** The app's stylesheet. Each page needs it. */
export const Styles = () => <link rel="stylesheet" href={URL_OF_STYLES} precedence="default" />;
