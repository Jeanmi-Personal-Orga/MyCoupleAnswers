import { File } from 'expo-file-system';
import { widgetsDirectory } from 'expo-widgets';

import LastItemWidget, { type LastItemWidgetProps } from '@/widgets/LastItemWidget';

const IMAGE_FILE_NAME = 'last-item.jpg';

type LastItemInput = Omit<LastItemWidgetProps, 'imageUri'> & {
  /** URL (http(s), ex. URL signée Supabase Storage) ou URI file:// locale de l'image. */
  imageSource?: string;
};

/**
 * Met à jour le widget « Dernier envoi ».
 * Une image éventuelle est copiée dans le dossier partagé (App Group), le seul
 * endroit que l'extension widget peut lire.
 * NB : garder les images petites (< ~1000 px) : la mémoire d'un widget est limitée (~30 Mo).
 */
export async function updateLastItemWidget(input: LastItemInput): Promise<void> {
  const { imageSource, ...rest } = input;
  let imageUri: string | undefined;

  if (imageSource && widgetsDirectory) {
    const destination = new File(widgetsDirectory, IMAGE_FILE_NAME);
    if (destination.exists) destination.delete();

    if (imageSource.startsWith('file://')) {
      new File(imageSource).copySync(destination);
    } else {
      await File.downloadFileAsync(imageSource, destination, { idempotent: true });
    }
    imageUri = destination.uri;
  }

  LastItemWidget.updateSnapshot({ ...rest, imageUri });
}
