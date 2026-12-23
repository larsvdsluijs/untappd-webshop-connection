import { ApplicationConfig, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideRouter } from '@angular/router';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    // App toont zelf de juiste weergave, zodat het overzicht (filters, "Toon meer", scrollpositie) blijft bestaan.
    provideRouter([
      { path: '', children: [] },
      { path: 'bier/:shop/:beer', children: [] },
      { path: '**', redirectTo: '' },
    ]),
  ]
};
