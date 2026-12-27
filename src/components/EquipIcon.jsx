import { useState } from 'react';

export const equipmentIconUrl = (icon) => `${import.meta.env.BASE_URL}equipment-icons/${icon}.svg`;

// 器材贴图：统一走 SVG 资源，加载失败回退 placeholder.svg，并始终输出 alt 文本
export function EquipIcon({ item, size = 44, className = '', loading = 'lazy' }) {
  const [failed, setFailed] = useState(false);
  const icon = failed || !item?.icon ? 'placeholder' : item.icon;
  const alt = failed
    ? `器材贴图缺失占位图：${item?.name || '未知器材'}`
    : item?.iconAlt || `${item?.name || '器材'} 图标`;
  return (
    <img
      className={`equip-img ${className}`}
      src={equipmentIconUrl(icon)}
      alt={alt}
      width={size}
      height={size}
      loading={loading}
      draggable={false}
      onError={() => setFailed(true)}
      style={{ width: size, height: size }}
    />
  );
}
