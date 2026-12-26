import { NativeSelect } from './NativeSelect';

type Props = {
	name: 'type' | 'location' | 'mode';
	label: string;
	placeholder: string;
	options: [string, string][];
	value: string;
	disabled: boolean;
	onChange: (value: string) => void;
};

export function JobFilter({ name, label, placeholder, options, value, disabled, onChange }: Props) {
	// A bookmarked location can disappear when its last job closes. Keep the
	// active filter visible and let the visitor reset it with the first option.
	const unavailable = value !== '' && !options.some(([key]) => key === value);
	return (
		<label className="jb-filter-field">
			<span>{label}</span>
			<NativeSelect name={name} disabled={disabled} value={value} onChange={(event) => onChange(event.target.value)}>
				<option value="">{placeholder}</option>
				{unavailable && <option value={value} disabled>Unavailable</option>}
				{options.map(([key, text]) => <option key={key} value={key}>{text}</option>)}
			</NativeSelect>
		</label>
	);
}
