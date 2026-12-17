export default function AceBrandLogo({
  variant = 'nav',
  height,
  className = '',
  style = {},
}) {
  const defaultHeights = {
    nav: 40,
    footer: 44,
    auth: 40,
    sidebar: 36,
    compact: 32,
  };

  const resolvedHeight = height ?? defaultHeights[variant] ?? 40;
  const onDark = variant === 'footer' || variant === 'auth';

  return (
    <img
      src="/mdcatFinalLogo.jpg"
      alt="AceMDCAT"
      className={className}
      style={{
        height: `${resolvedHeight}px`,
        width: 'auto',
        display: 'block',
        objectFit: 'contain',
        borderRadius: onDark ? '10px' : '6px',
        backgroundColor: onDark ? '#ffffff' : 'transparent',
        padding: onDark ? '3px 8px' : '0',
        boxShadow: onDark ? '0 4px 14px rgba(0, 0, 0, 0.14)' : 'none',
        flexShrink: 0,
        ...style,
      }}
    />
  );
}
