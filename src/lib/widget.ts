import { File, Paths } from 'expo-file-system';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import { widgetsDirectory } from 'expo-widgets';

import LastItemWidget, { type LastItemWidgetProps } from '@/widgets/LastItemWidget';

const IMAGE_FILE_NAME = 'last-item.jpg';
/** La mémoire d'un widget est très limitée (~30 Mo) : petite image. */
const WIDGET_IMAGE_WIDTH = 500;

type LastItemInput = Omit<LastItemWidgetProps, 'imageUri'> & {
  /** URL (http(s), ex. URL signée Supabase Storage) ou URI file:// locale de l'image. */
  imageSource?: string;
};

/**
 * Met à jour le widget « Dernier envoi ».
 * Une image éventuelle est réduite puis copiée dans le dossier partagé (App Group),
 * le seul endroit que l'extension widget peut lire.
 * ⚠️ N'importer ce module que hors Expo Go (voir widget-sync.ts).
 */
export async function updateLastItemWidget(input: LastItemInput): Promise<void> {
  const { imageSource, ...rest } = input;
  let imageUri: string | undefined;

  if (imageSource && widgetsDirectory) {
    let local = imageSource;
    if (!imageSource.startsWith('file://')) {
      const downloaded = await File.downloadFileAsync(imageSource, new File(Paths.cache, 'widget-download'), {
        idempotent: true,
      });
      local = downloaded.uri;
    }

    const context = ImageManipulator.manipulate(local);
    context.resize({ width: WIDGET_IMAGE_WIDTH });
    const image = await context.renderAsync();
    const small = await image.saveAsync({ format: SaveFormat.JPEG, compress: 0.8 });

    const destination = new File(widgetsDirectory, IMAGE_FILE_NAME);
    if (destination.exists) destination.delete();
    new File(small.uri).copySync(destination);
    imageUri = destination.uri;
  }

  LastItemWidget.updateSnapshot({ ...rest, imageUri });
}
