import type { ComponentPropsWithRef } from 'react';
import { Icon } from '../icons/Icon';

type Props = Omit<ComponentPropsWithRef<'select'>, 'className' | 'multiple' | 'size'>;

/** React 19 passes the form's ref through to the native single-select. */
export function NativeSelect(props: Props) {
	return (
		<span className="control-with-icon control-with-icon--end">
			<select {...props} className="ui-control" />
			<Icon name="chevron-down" />
		</span>
	);
}
