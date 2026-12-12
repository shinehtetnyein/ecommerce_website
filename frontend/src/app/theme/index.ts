import { componentTokens } from './components';
import { palette } from './palette';
import { typography } from './typography';

export const theme = {
  palette,
  typography,
  components: componentTokens,
} as const;

export { componentTokens, palette, typography };
