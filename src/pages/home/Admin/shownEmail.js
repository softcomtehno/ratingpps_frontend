// Адреса @users.invalid — заглушки для людей без почты.
export const shownEmail = (email) => (!email || email.endsWith("@users.invalid") ? "без почты" : email);
