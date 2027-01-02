const article = document.querySelector('#naskah');
const status = document.querySelector('#status');

const theme = document.querySelector('#theme');
const themeKey = 'mybooks:memories:theme';

try {
  const saved = localStorage.getItem(themeKey);
  if (['auto', 'light', 'dark'].includes(saved)) theme.value = saved;
} catch {
  // The selector is still available for this visit.
}

function applyTheme() {
  document.documentElement.dataset.theme = theme.value;
}

theme.addEventListener('change', () => {
  applyTheme();
  try {
    localStorage.setItem(themeKey, theme.value);
  } catch {
    // Keep the selected theme for this visit.
  }
});
applyTheme();

async function copySection(section, button, title) {
  const text = Array.from(section.querySelectorAll('h2, h3, p, figcaption'), node => node.textContent).join('\n\n');
  let copied = false;
  try {
    await navigator.clipboard.writeText(text);
    copied = true;
  } catch {
    const field = document.createElement('textarea');
    field.value = text;
    field.readOnly = true;
    field.className = 'visually-hidden';
    document.body.append(field);
    field.select();
    try {
      copied = document.execCommand('copy');
    } catch {
      copied = false;
    } finally {
      field.remove();
      button.focus();
    }
  }

  const label = copied ? 'Tersalin' : 'Gagal menyalin';
  button.textContent = label;
  document.querySelector('#copy-status').textContent = label + ': ' + title;
  setTimeout(() => { button.textContent = 'Salin'; }, 2000);
}

function renderParagraph(block) {
  const paragraph = document.createElement('p');
  const parts = block.replace(/\r?\n/g, ' ').split(/\[\[sitasi:[ \t]*([^\]]+)\]\]/gi);
  parts.forEach((part, index) => {
    if (index % 2 === 0) {
      paragraph.append(part);
    } else {
      const citation = document.createElement('span');
      citation.dataset.citation = part.trim();
      citation.setAttribute('aria-hidden', 'true');
      paragraph.append(citation);
    }
  });
  return paragraph;
}

let sectionLinks = [];
let activeSection = null;
let sectionUpdatePending = false;

function updateActiveSection() {
  if (!sectionLinks.length) return;
  const readingLine = Math.min(144, window.innerHeight * 0.25);
  let current = sectionLinks[0];
  for (const entry of sectionLinks) {
    if (entry.anchor.getBoundingClientRect().top > readingLine) break;
    current = entry;
  }

  if (activeSection === current.link) return;
  activeSection?.removeAttribute('aria-current');
  activeSection = current.link;
  activeSection.setAttribute('aria-current', 'location');

  const list = document.querySelector('#toc-sections');
  const itemBounds = activeSection.getBoundingClientRect();
  const listBounds = list.getBoundingClientRect();
  if (itemBounds.top < listBounds.top) {
    list.scrollTop -= listBounds.top - itemBounds.top;
  } else if (itemBounds.bottom > listBounds.bottom) {
    list.scrollTop += itemBounds.bottom - listBounds.bottom;
  }
}

function scheduleSectionUpdate() {
  if (sectionUpdatePending) return;
  sectionUpdatePending = true;
  requestAnimationFrame(() => {
    sectionUpdatePending = false;
    updateActiveSection();
  });
}

window.addEventListener('scroll', scheduleSectionUpdate, { passive: true });
window.addEventListener('resize', scheduleSectionUpdate);
window.addEventListener('hashchange', scheduleSectionUpdate);

const headingObserver = new ResizeObserver(entries => {
  for (const { target } of entries) {
    target.parentElement.style.setProperty('--chapter-heading-height', target.offsetHeight + 'px');
  }
  scheduleSectionUpdate();
});

function renderText(text) {
  headingObserver.disconnect();
  sectionLinks = [];
  activeSection = null;
  const fragment = document.createDocumentFragment();
  let chapter = fragment;
  let container = fragment;
  const toc = document.querySelector('#toc-sections');
  const tocItems = document.createDocumentFragment();
  let headingCount = 0;

  for (const block of text.trim().split(/\r?\n(?:[ \t]*\r?\n)+/)) {
    if (!block.trim()) continue;

    const heading = block.match(/^(#{1,2})[ \t]+([^\r\n]+)$/);
    const photo = block.match(/^\[foto:[ \t]*([^\]|\r\n/\\]+?)(?:[ \t]*\|[ \t]*([^\r\n\]]+))?\]$/i);

    const reference = block.match(/^\[\[referensi:[ \t]*([^\r\n]+)\]\]$/i);

    if (heading) {
      const isChapter = heading[1] === '#';
      const section = document.createElement('section');
      section.className = isChapter ? 'chapter' : 'subsection';
      (isChapter ? fragment : chapter).append(section);
      if (isChapter) chapter = section;
      container = section;

      const row = document.createElement('div');
      row.className = 'section-heading';
      const title = document.createElement(isChapter ? 'h2' : 'h3');
      title.textContent = heading[2];
      const anchor = document.createElement('span');
      anchor.className = 'section-anchor';
      anchor.id = 'bagian-' + ++headingCount;
      const tocItem = document.createElement('li');
      if (!isChapter) tocItem.className = 'toc-subsection';
      const tocLink = document.createElement('a');
      tocLink.href = '#' + anchor.id;
      tocLink.textContent = heading[2];
      tocItem.append(tocLink);
      tocItems.append(tocItem);
      sectionLinks.push({ anchor, link: tocLink });
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'copy-section';
      button.textContent = 'Salin';
      button.setAttribute('aria-label', 'Salin bagian ' + heading[2]);
      button.addEventListener('click', () => copySection(section, button, heading[2]));
      row.append(title, button);
      section.append(anchor, row);
    } else if (photo && /\.(avif|gif|jpe?g|png|webp)$/i.test(photo[1].trim())) {
      const filename = photo[1].trim();
      const caption = photo[2]?.trim() || '';
      const figure = document.createElement('figure');
      const image = document.createElement('img');
      image.src = './foto/' + encodeURIComponent(filename);
      image.alt = caption || filename;
      image.loading = 'lazy';
      image.decoding = 'async';
      figure.append(image);

      if (caption) {
        const label = document.createElement('figcaption');
        label.textContent = caption;
        figure.append(label);
      }
      container.append(figure);
    } else if (reference) {
      const element = document.createElement('div');
      element.dataset.reference = reference[1].trim();
      element.setAttribute('aria-hidden', 'true');
      container.append(element);
    } else {
      container.append(renderParagraph(block));
    }
  }

  article.replaceChildren(fragment);
  for (const heading of article.querySelectorAll('.chapter > .section-heading')) {
    heading.parentElement.style.setProperty('--chapter-heading-height', heading.offsetHeight + 'px');
    headingObserver.observe(heading);
  }
  toc.replaceChildren(tocItems);
  document.querySelector('#toc-current').hidden = headingCount === 0;
  if (window.location.hash) {
    document.getElementById(window.location.hash.slice(1))?.scrollIntoView();
  }
  scheduleSectionUpdate();
}

async function fetchText(path) {
  const response = await fetch(path);
  if (!response.ok) throw new Error('Gagal memuat ' + path);
  return response.text();
}

async function listChapterFiles() {
  const endpoint = 'https://api.github.com/repos/iamcliff/MyBooks/contents/Memories%20of%20Unbelonging/bab?ref=main';
  const response = await fetch(endpoint);
  if (!response.ok) throw new Error('Daftar file GitHub gagal dimuat.');
  const entries = await response.json();
  return sortChapterFiles(entries.filter(entry => entry.type === 'file').map(entry => entry.name));
}

function chapterOrder(name) {
  const title = name.slice(0, -4).replace(/[-_]+/g, ' ').trim();
  if (/^(pendahuluan|introduction)\b/i.test(title)) return 0;
  if (/^(penutup|kesimpulan|epilog|conclusion|epilogue)\b/i.test(title)) return 2;
  return 1;
}

function sortChapterFiles(names) {
  const collator = new Intl.Collator('id', { numeric: true });
  return [...new Set(names)]
    .filter(name => /^[^/\\]+\.txt$/i.test(name) && !name.startsWith('.'))
    .sort((first, second) => chapterOrder(first) - chapterOrder(second) || collator.compare(first, second));
}

async function showChapter(file, readChapter) {
  status.hidden = false;
  status.textContent = 'Memuat naskah…';
  try {
    const text = await readChapter(file);
    renderText(text.replace(/^\uFEFF/, ''));
    status.textContent = 'Bab ini masih kosong.';
    status.hidden = Boolean(text.trim());
  } catch {
    renderText('');
    status.textContent = 'Isi bab gagal dimuat.';
  }
}

function showChapterLinks(chapters, activeFile, readLocal) {
  const list = document.querySelector('#daftar-bab');
  list.replaceChildren();
  for (const file of chapters) {
    const item = document.createElement('li');
    const link = document.createElement('a');
    link.href = readLocal ? '#naskah' : '?bab=' + encodeURIComponent(file);
    link.textContent = file.slice(0, -4).replaceAll('_', ' ');
    if (file === activeFile) link.setAttribute('aria-current', 'page');
    if (readLocal) {
      link.addEventListener('click', event => {
        event.preventDefault();
        list.querySelector('[aria-current]')?.removeAttribute('aria-current');
        link.setAttribute('aria-current', 'page');
        showChapter(file, readLocal);
      });
    }
    item.append(link);
    list.append(item);
  }
}

async function loadChapter() {
  try {
    const chapters = await listChapterFiles();
    if (!chapters.length) {
      status.textContent = 'Belum ada file .txt di folder bab.';
      return;
    }
    const requested = new URLSearchParams(window.location.search).get('bab');
    const activeFile = chapters.includes(requested) ? requested : chapters[0];
    showChapterLinks(chapters, activeFile);
    await showChapter(activeFile, file => fetchText('./bab/' + encodeURIComponent(file)));
  } catch {
    status.textContent = 'Daftar bab gagal dimuat. Cek apakah perubahan sudah terbit di GitHub Pages.';
  }
}

if (window.location.protocol === 'file:') {
  const picker = document.querySelector('#local-chapters');
  picker.hidden = false;
  status.hidden = true;
  const input = picker.querySelector('input');
  picker.querySelector('button').addEventListener('click', () => input.click());
  input.addEventListener('change', event => {
    const files = new Map(Array.from(event.target.files)
      .filter(file => file.webkitRelativePath.split('/').length === 2)
      .map(file => [file.name, file]));
    const chapters = sortChapterFiles([...files.keys()]);
    showChapterLinks(chapters, chapters[0], file => files.get(file).text());
    if (chapters.length) {
      showChapter(chapters[0], file => files.get(file).text());
    } else {
      renderText('');
      status.hidden = false;
      status.textContent = 'Folder yang dipilih tidak berisi file bab .txt.';
    }
  });
} else if (window.location.hostname === 'iamcliff.github.io') {
  loadChapter();
} else {
  status.textContent = 'Buka index.html langsung dari File Explorer atau lewat GitHub Pages.';
}
