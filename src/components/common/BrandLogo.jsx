import logo from '../../assets/V-Eval-original.svg';
import logoMark from '../../assets/V-Eval-mark.svg';

export default function BrandLogo({ className = 'w-36', inverted = false, markOnly = false }) {
  if (markOnly) {
    return (
      <img
        src={logoMark}
        alt="V-Eval"
        width={512}
        height={512}
        draggable={false}
        className={`block shrink-0 object-contain ${inverted ? 'brightness-0 invert' : ''} ${className}`}
      />
    );
  }

  return (
    <img
      src={logo}
      alt="V-Eval"
      width={715}
      height={296}
      draggable={false}
      className={`block h-auto shrink-0 object-contain ${inverted ? 'brightness-0 invert' : ''} ${className}`}
    />
  );
}
