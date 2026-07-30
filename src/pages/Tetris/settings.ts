import {z} from 'zod';
import {Color} from '../../common/constants';
import {Settings} from '../../common/utils/settings';

export const Columns = 10;
export const Rows = 20;

const maxBoardHeight = window.innerHeight * 0.85;
const maxBoardWidth = window.innerWidth * 0.6;

const schema = z
	.object({
		game: z.object({
			maxLevel: z.number().int().gte(1).lte(99),
			speed: z.number().gte(25).lte(200),
		}),
		color: z.object({
			background: z.string(),
			board: z.string(),
		}),
		constant: z.object({
			cellSize: z.number().gt(0),
		}),
	})
	.default({
		game: {
			maxLevel: 99,
			speed: 100,
		},
		color: {
			background: Color.Neutral[950],
			board: Color.Neutral[900],
		},
		constant: {
			cellSize: Math.floor(Math.min(maxBoardHeight / Rows, maxBoardWidth / Columns)),
		},
	});

export const TetrisSettings = new Settings('Tetris', schema);
