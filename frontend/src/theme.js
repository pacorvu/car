import { extendTheme } from '@chakra-ui/react';

const theme = extendTheme({
  colors: {
    brand: {
      gold: '#d4aa61',
      dark: '#1f363d',
      50: '#fcf8ee',
      100: '#f5e8cc',
      200: '#edd8aa',
      300: '#e6c888',
      400: '#deb866',
      500: '#d4aa61', // Primary Gold
      600: '#aa884e',
      700: '#80663a',
      800: '#554427',
      900: '#1f363d', // Primary Dark
    },
  },
  fonts: {
    heading: `'Inter', sans-serif`,
    body: `'Inter', sans-serif`,
  },
  components: {
    Button: {
      baseStyle: {
        fontWeight: 'bold',
      },
      variants: {
        solid: (props) => ({
          bg: props.colorScheme === 'brand' ? 'brand.500' : undefined,
          color: props.colorScheme === 'brand' ? 'white' : undefined,
          _hover: {
            bg: props.colorScheme === 'brand' ? 'brand.600' : undefined,
          },
        }),
      },
    },
  },
});

export default theme;
