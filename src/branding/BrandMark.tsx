import React from 'react';
import './brand.css';

const icons = '/icons/01b';

export default function BrandMark() {
  return (
    <span className="studyx-brand-mark" aria-hidden="true">
      <img className="studyx-icon-standard" src={icons + '/icon-standard.svg'} width="44" height="44" alt="" />
      <img className="studyx-icon-dark" src={icons + '/icon-dark.svg'} width="44" height="44" alt="" />
      <img className="studyx-icon-light" src={icons + '/icon-light.svg'} width="44" height="44" alt="" />
    </span>
  );
}

export function BrandWordmark() {
  return (
    <span className="studyx-wordmark" aria-hidden="true">
      <img className="studyx-logo-dark" src={icons + '/logo-dark.svg'} width="128" height="25" alt="" />
      <img className="studyx-logo-light" src={icons + '/logo-light.svg'} width="128" height="25" alt="" />
      <img className="studyx-logo-purple" src={icons + '/logo-purple.svg'} width="128" height="25" alt="" />
    </span>
  );
}
