/**
 * YouTube პლეილისტის ID-ს ექსტრაქცია ბმულიდან
 */
export function extractPlaylistId(url: string): string | null {
  const match = url.match(/[&?]list=([^&]+)/i);
  return match ? match[1] : null;
}

/**
 * YouTube ვიდეოს ID-ს ექსტრაქცია ბმულიდან
 */
export function extractVideoId(url: string): string | null {
  const regExp = /^.*((youtu.be\/)|(v\/)|(\/u\/\w\/)|(embed\/)|(watch\?))\??v?=?([^#&?]*).*/;
  const match = url.match(regExp);
  return (match && match[7].length === 11) ? match[7] : null;
}

/**
 * მონაცემების ექსპორტი JSON ფაილად
 */
export function exportData(data: any, filename: string) {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${filename}.json`;
  link.click();
  URL.revokeObjectURL(url);
}

/**
 * Tailwind კლასების გაერთიანება (საჭიროების შემთხვევაში)
 */
export function cn(...inputs: any[]) {
  return inputs.filter(Boolean).join(' ');
}
