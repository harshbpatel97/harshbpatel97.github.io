const PHONE = /(?<![\w-])(?:\+?\d{1,2}[\s.-]?)?\(?\d{3}\)?[\s.-]?\d{3}[\s.-]?\d{4}(?![\w-])/;

/** True when the text contains something shaped like a phone number. */
export const findPhone = (text: string) => PHONE.test(text);
