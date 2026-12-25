const PHONE = /(?<!\d)(?:\+?\d{1,2}[ .-]?)?\(?\d{3}\)?[ .-]?\d{3}[ .-]?\d{4}(?!\d)/;

/** True when the text contains something shaped like a phone number, including the dashes and spaces PDFs use. */
export const findPhone = (text: string) =>
  PHONE.test(
    text
      .replace(/[\u2010-\u2015\u2212\u00ad]/g, '-')
      .replace(/\s+/g, ' ')
      .replace(/ ?([-.]) ?/g, '$1'),
  );
