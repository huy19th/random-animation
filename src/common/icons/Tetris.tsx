import {SvgIcon, SvgIconOwnProps} from '@mui/material';

export function TetrisIcon(props: SvgIconOwnProps) {
	return (
		<SvgIcon {...props} viewBox='0 0 24 24'>
			<rect x={2} y={2} width={7} height={7} rx={1} fill='currentColor' />
			<rect x={10} y={2} width={7} height={7} rx={1} fill='currentColor' />
			<rect x={10} y={10} width={7} height={7} rx={1} fill='currentColor' />
			<rect x={10} y={18} width={7} height={4} rx={1} fill='currentColor' opacity={0.4} />
		</SvgIcon>
	);
}
