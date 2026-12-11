import sharp from 'sharp';

const icon = new URL('../public/icons/icon.svg',import.meta.url);
const maskable = new URL('../public/icons/maskable.svg',import.meta.url);
const outputs = [
  [icon,192,'icon-192.png'],
  [icon,512,'icon-512.png'],
  [icon,180,'apple-touch-icon.png'],
  [maskable,512,'icon-maskable-512.png'],
];
const {fileURLToPath} = await import('node:url');
await Promise.all(outputs.map(([source,size,name]) =>
  sharp(fileURLToPath(source)).resize(size,size).png().toFile(fileURLToPath(new URL(name,icon))),
));
