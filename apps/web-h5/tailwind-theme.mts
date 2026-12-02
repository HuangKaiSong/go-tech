import { UIPlugin } from '@go-tech/tailwind-plugin';

const brandOrange = '24.6 95% 53.1%';
const brandColors = { primary: brandOrange, ring: brandOrange } as const;

export default UIPlugin({
  color: {
    base: 'orange',
    light: brandColors,
    dark: brandColors
  }
});
