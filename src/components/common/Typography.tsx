import React from 'react';
import { typography } from '../../config/designTokens';

type TypographyVariant = keyof typeof typography;

interface TypographyProps extends React.HTMLAttributes<HTMLElement> {
  variant: TypographyVariant;
  as?: 'p' | 'span' | 'div' | 'h1' | 'h2' | 'h3' | 'h4' | 'h5' | 'h6';
  children: React.ReactNode;
  className?: string;
}

export const Typography: React.FC<TypographyProps> = ({
  variant,
  as: Component = 'p',
  children,
  className = '',
  style,
  ...props
}) => {
  const typographyStyle = typography[variant] as any;

  const computedStyle: React.CSSProperties = {
    fontFamily: Array.isArray(typographyStyle.fontFamily)
      ? typographyStyle.fontFamily.join(', ')
      : (typographyStyle.fontFamily as string),
    fontSize: typographyStyle.fontSize,
    lineHeight: typographyStyle.lineHeight,
    fontWeight: typographyStyle.fontWeight,
    ...(typographyStyle.letterSpacing && { letterSpacing: typographyStyle.letterSpacing }),
    ...(typographyStyle.textTransform && { textTransform: typographyStyle.textTransform }),
    ...style,
  };

  return React.createElement(
    Component as any,
    {
      style: computedStyle,
      className: `text-text-primary ${className}`,
      ...props,
    },
    children
  );
};

// Convenience components
export const DisplayXL: React.FC<Omit<TypographyProps, 'variant'>> = (props) => (
  <Typography variant="display-xl" as="h1" {...props} />
);

export const DisplayLg: React.FC<Omit<TypographyProps, 'variant'>> = (props) => (
  <Typography variant="display-lg" as="h1" {...props} />
);

export const DisplayMd: React.FC<Omit<TypographyProps, 'variant'>> = (props) => (
  <Typography variant="display-md" as="h2" {...props} />
);

export const HeadingLg: React.FC<Omit<TypographyProps, 'variant'>> = (props) => (
  <Typography variant="heading-lg" as="h3" {...props} />
);

export const HeadingMd: React.FC<Omit<TypographyProps, 'variant'>> = (props) => (
  <Typography variant="heading-md" as="h4" {...props} />
);

export const HeadingSm: React.FC<Omit<TypographyProps, 'variant'>> = (props) => (
  <Typography variant="heading-sm" as="h5" {...props} />
);

export const BodyLg: React.FC<Omit<TypographyProps, 'variant'>> = (props) => (
  <Typography variant="body-lg" as="p" {...props} />
);

export const BodyMd: React.FC<Omit<TypographyProps, 'variant'>> = (props) => (
  <Typography variant="body-md" as="p" {...props} />
);

export const BodySm: React.FC<Omit<TypographyProps, 'variant'>> = (props) => (
  <Typography variant="body-sm" as="p" {...props} />
);

export const Caption: React.FC<Omit<TypographyProps, 'variant'>> = (props) => (
  <Typography variant="caption" as="span" {...props} />
);
