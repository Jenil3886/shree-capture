export type ShootDetails = {
  category: string;
  name: string;
  city: string;
  date: string;
};
export function createEnquiryMessage(template: string, details: ShootDetails) {
  const fields: Record<string, string> = {
    customerName: details.name,
    eventType: details.category,
    location: details.city,
    eventDate: formatPreferredDate(details.date),
  };
  return template
    .split(/\r?\n/)
    .flatMap((line) => {
      let missing = false;
      const rendered = line.replace(
        /\{(customerName|eventType|location|eventDate)\}/g,
        (_, key: string) => {
          if (!fields[key]) missing = true;
          return fields[key];
        },
      );
      return missing ? [] : [rendered];
    })
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function formatPreferredDate(value: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return '';
  const [, year, month, day] = match;
  const date = new Date(Number(year), Number(month) - 1, Number(day));
  if (
    date.getFullYear() !== Number(year) ||
    date.getMonth() !== Number(month) - 1 ||
    date.getDate() !== Number(day)
  ) {
    return '';
  }

  return new Intl.DateTimeFormat('en-GB', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(date);
}

export function createWhatsAppUrl(phone: string, message: string): string {
  return `https://wa.me/${phone}?text=${encodeURIComponent(message)}`;
}

export function createPackageEnquiryMessage(
  name: string,
  quotationUrl: string,
  price?: string,
): string {
  return [
    'Hello Shree Capture,',
    "I'd like to discuss and customize the following photography package.",
    [
      `*Package:* ${name}`,
      ...(price ? [`*Package Price:* ${price}`] : []),
    ].join('\n'),
    `*Quotation Link:*\n${quotationUrl}`,
    'Please let me know the available customization options.',
  ].join('\n\n');
}
