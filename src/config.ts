/**
 * აპლიკაციის ცენტრალური კონფიგურაცია
 * განსაზღვრავს გლობალურ სტილებს, დაშორებებს და მუდმივებს.
 */

export const themeConfig = {
  colors: {
    background: '#FAFAF7', // რბილი თეთრი
    surface: 'rgba(255, 255, 255, 0.7)', // გამჭვირვალე ზედაპირი Glassmorphism-ისთვის
    border: 'rgba(229, 231, 235, 0.5)',
    primary: '#26211C', // მუქი ტექსტი და აქცენტები
    secondary: '#7B7268', // ნაცრისფერი ტექსტი
    accent: '#3B82F6', // ლურჯი აქცენტი (საჭიროების შემთხვევაში)
  },
  spacing: {
    container: 'p-6 md:p-10',
    cardPadding: 'p-6',
    borderRadius: 'rounded-xl',
  },
  animation: {
    transition: { type: 'spring', stiffness: 300, damping: 30 },
  }
};

export const STORAGE_KEY = 'minimalist_yt_playlists';
