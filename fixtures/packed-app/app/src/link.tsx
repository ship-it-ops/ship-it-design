import type { LinkComponentProps } from '@ship-it-ui/ui';
import { forwardRef } from 'react';
import { Link } from 'react-router';

export const AppLink = forwardRef<HTMLAnchorElement, LinkComponentProps>(
  ({ href, ...rest }, ref) => <Link ref={ref} to={href} {...rest} />,
);
AppLink.displayName = 'AppLink';
