export default function AceBrandLogo({
  variant = 'nav',
  height,
  className = '',
  style = {},
}) {
  const defaultHeights = {
    nav: 42,
    footer: 48,
    auth: 46,
    emerald: 42,
    sidebar: 38,
    compact: 34,
  };

  const resolvedHeight = height ?? defaultHeights[variant] ?? 42;
  const onDark = variant === 'footer' || variant === 'sidebar';
  const useYellowLogo = variant === 'auth' || variant === 'emerald';

  return (
    <img
      src={useYellowLogo ? '/mdcatLogoYellow.png' : '/mdcatFinalLogo.png'}
      alt="AceMDCAT"
      className={className}
      style={{
        height: `${resolvedHeight}px`,
        width: 'auto',
        display: 'block',
        objectFit: 'contain',
        backgroundColor: 'transparent',
        filter: useYellowLogo
          ? 'drop-shadow(0 3px 10px rgba(0, 0, 0, 0.35))'
          : onDark
            ? 'drop-shadow(0 2px 10px rgba(255, 255, 255, 0.24))'
            : 'none',
        flexShrink: 0,
        ...style,
      }}
    />
  );
}
