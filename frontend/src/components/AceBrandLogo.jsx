export default function AceBrandLogo({
  variant = 'nav',
  height,
  className = '',
  style = {},
}) {
  const defaultHeights = {
    nav: 42,
    footer: 48,
    auth: 44,
    sidebar: 38,
    compact: 34,
  };

  const resolvedHeight = height ?? defaultHeights[variant] ?? 42;
  const onDark = variant === 'footer' || variant === 'auth' || variant === 'sidebar';

  return (
    <img
      src="/mdcatFinalLogo.png"
      alt="AceMDCAT"
      className={className}
      style={{
        height: `${resolvedHeight}px`,
        width: 'auto',
        display: 'block',
        objectFit: 'contain',
        backgroundColor: 'transparent',
        filter: onDark ? 'drop-shadow(0 2px 10px rgba(255, 255, 255, 0.24))' : 'none',
        flexShrink: 0,
        ...style,
      }}
    />
  );
}
