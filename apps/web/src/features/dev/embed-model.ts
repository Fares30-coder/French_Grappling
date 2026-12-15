import { DefaultLoadingManager } from 'three';
import model from '../../../public/models/fighter.v3.glb?inline';

// Offline page: serve the viewer's model from the bundle. Must run before the viewer is imported,
// which preloads the model.
DefaultLoadingManager.setURLModifier((url) => (url === '/models/fighter.v3.glb' ? model : url));
