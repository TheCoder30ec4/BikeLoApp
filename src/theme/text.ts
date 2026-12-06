import type { TextStyle } from 'react-native';
import { fonts, typeScale } from './tokens';

const display = (size: number): TextStyle => ({
  fontFamily: fonts.display,
  fontSize: size,
  lineHeight: Math.round(size * 1.1),
  textTransform: 'uppercase',
  fontStyle: 'italic',
});

const body = (size: number, family: string = fonts.body): TextStyle => ({
  fontFamily: family,
  fontSize: size,
  lineHeight: Math.round(size * 1.4),
});

export const textStyles = {
  display1: display(typeScale.display1),
  display2: display(typeScale.display2),
  display3: display(typeScale.display3),
  title: body(typeScale.title, fonts.bodyBold),
  body: body(typeScale.body),
  small: body(typeScale.small),
  caption: body(typeScale.caption),
} satisfies Record<'display1' | 'display2' | 'display3' | 'title' | 'body' | 'small' | 'caption', TextStyle>;
