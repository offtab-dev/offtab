export interface ShadowPage {
  /** Goes in Offtab's page. The rest is inside its shadow root. */
  readonly host: HTMLElement;
  readonly content: HTMLElement;
  readonly portalContainer: HTMLElement;
}

export const createShadowPage = (): ShadowPage => {
  const host = document.createElement('div');
  const content = document.createElement('div');
  const portalContainer = document.createElement('div');
  host.style.height = '100%';
  content.style.height = '100%';
  // Takes no space, and its children are laid out as if they were in the shadow root itself.
  portalContainer.style.display = 'contents';
  host.attachShadow({ mode: 'open' }).append(content, portalContainer);
  return { host, content, portalContainer };
};

const loadStylesheet = (page: ShadowPage, url: string): Promise<CSSStyleSheet | null> =>
  new Promise((resolve, reject) => {
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = url;
    // Without CORS, a script can't read the rules.
    link.crossOrigin = 'anonymous';
    link.addEventListener('load', () => {
      resolve(link.sheet);
    });
    link.addEventListener('error', () => {
      reject(new Error(`The stylesheet couldn't be loaded: ${url}`));
    });
    page.content.before(link);
  });

/** Loads stylesheets into the page's shadow root. Its host must be in the document already. */
export const loadStylesheets = async (
  page: ShadowPage,
  urls: readonly string[],
): Promise<readonly CSSStyleSheet[]> => {
  const sheets = await Promise.all(urls.map((url) => loadStylesheet(page, url)));
  return sheets.filter((sheet) => sheet !== null);
};

/**
 * Copies `@property` rules to the document, because Chromium ignores them in a shadow root.
 * Tailwind's shadows, borders and transforms need them. Returns a function that removes them.
 */
export const shareProperties = (sheets: readonly CSSStyleSheet[]): (() => void) => {
  const shared = new CSSStyleSheet();
  const rules = sheets.flatMap((sheet) => [...sheet.cssRules]);
  for (const rule of rules) {
    if (rule instanceof CSSPropertyRule) shared.insertRule(rule.cssText);
  }
  document.adoptedStyleSheets.push(shared);
  return () => {
    document.adoptedStyleSheets = document.adoptedStyleSheets.filter((sheet) => sheet !== shared);
  };
};

const findFocusedElement = (): Element | null => {
  let element = Reflect.get(Document.prototype, 'activeElement', document);
  while (element?.shadowRoot?.activeElement) element = element.shadowRoot.activeElement;
  return element;
};

/**
 * Makes `document.activeElement` give the element that has focus, even in a shadow root, where it
 * usually gives the host. Radix and other libraries rely on it to move focus in menus and dialogs.
 * Returns a function that puts it back.
 */
export const exposeFocusedElement = (): (() => void) => {
  Object.defineProperty(document, 'activeElement', { configurable: true, get: findFocusedElement });
  return () => {
    Reflect.deleteProperty(document, 'activeElement');
  };
};
