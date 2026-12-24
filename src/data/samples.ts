import productBottleImg from '../assets/images/sample_product_bottle_1797865748914.jpg';
import portraitWomanImg from '../assets/images/sample_portrait_woman_1797865751676.jpg';
import sportsCarImg from '../assets/images/sample_sports_car_1797865750433.jpg';
import cutePuppyImg from '../assets/images/sample_cute_puppy_1797865749305.jpg';
import botanicalSceneImg from '../assets/images/sample_botanical_scene_1797873993173.jpg';

import productBottleCutout from '../assets/images/cutout_product_bottle.png';
import portraitWomanCutout from '../assets/images/cutout_portrait_woman.png';
import sportsCarCutout from '../assets/images/cutout_sports_car.png';
import cutePuppyCutout from '../assets/images/cutout_cute_puppy.png';
import botanicalSceneCutout from '../assets/images/cutout_botanical_scene.png';

export interface SampleImage {
  id: string;
  label: string;
  category: string;
  fileName: string;
  src: string;
  cutoutSrc: string;
  alt: string;
}

export const SAMPLE_IMAGES: SampleImage[] = [
  {
    id: 'product',
    label: 'Products',
    category: 'Products',
    fileName: 'skincare-bottle.jpg',
    src: productBottleImg,
    cutoutSrc: productBottleCutout,
    alt: 'Pastel pink skincare bottle with fresh lemons',
  },
  {
    id: 'portrait',
    label: 'People',
    category: 'People',
    fileName: 'portrait-woman.jpg',
    src: portraitWomanImg,
    cutoutSrc: portraitWomanCutout,
    alt: 'Smiling woman with curly auburn hair in emerald sweater',
  },
  {
    id: 'car',
    label: 'Cars',
    category: 'Cars',
    fileName: 'red-sports-car.jpg',
    src: sportsCarImg,
    cutoutSrc: sportsCarCutout,
    alt: 'Sleek red sports car on a city street',
  },
  {
    id: 'animal',
    label: 'Animals',
    category: 'Animals',
    fileName: 'terrier-puppy.jpg',
    src: cutePuppyImg,
    cutoutSrc: cutePuppyCutout,
    alt: 'Wire-haired brown terrier puppy sitting in a kitchen',
  },
  {
    id: 'botanical',
    label: 'Botanical',
    category: 'Botanical',
    fileName: 'botanical-bouquet.jpg',
    src: botanicalSceneImg,
    cutoutSrc: botanicalSceneCutout,
    alt: 'Botanical bouquet in a glass vase on a sunlit table',
  },
];

export async function loadSampleAsFile(sample: SampleImage): Promise<File> {
  const response = await fetch(sample.src);
  if (!response.ok) {
    throw new Error('Could not load sample image');
  }
  const blob = await response.blob();
  const type =
    blob.type && blob.type.startsWith('image/') ? blob.type : 'image/jpeg';
  return new File([blob], sample.fileName, { type });
}
