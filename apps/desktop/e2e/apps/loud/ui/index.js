/** Shows a heading, and a note in the portal container. */
export const mount = (element, { portalContainer }) => {
  const heading = document.createElement('h1');
  heading.textContent = 'Loud page';
  element.append(heading);
  const note = document.createElement('p');
  note.textContent = 'Loud note';
  portalContainer.append(note);
};
