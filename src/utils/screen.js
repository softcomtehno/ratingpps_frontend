// Телефон — та же граница, что и в @media (max-width: 640px).
export const isPhone = () => Boolean(window.matchMedia?.("(max-width: 640px)").matches);
