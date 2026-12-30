import { expect, it } from 'vitest';
import { findSessionServices } from './hidden-paths';

// Offtab only looks for these on Linux. Windows would write the paths with backslashes.
it.skipIf(process.platform === 'win32')(
  'finds the services that start programs, wherever the bus is',
  () => {
    const folder = '/run/user/1000';
    const services = [`${folder}/systemd`, `${folder}/at-spi`, `${folder}/dbus-1`, `${folder}/bus`];
    const find = (address?: string) =>
      findSessionServices({ XDG_RUNTIME_DIR: folder, DBUS_SESSION_BUS_ADDRESS: address });

    expect(find()).toEqual(services);
    expect(find(`unix:path=${folder}/bus`)).toEqual(services);
    expect(find('unix:path=/tmp/dbus-1,guid=2')).toEqual([...services, '/tmp/dbus-1']);
    expect(findSessionServices({})).toEqual([]);
  },
);
