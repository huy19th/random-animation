import {darken} from '@mui/material';
import {useEffect, useRef, useState} from 'react';
import {Layer, Rect, Text} from 'react-konva';
import {useOutletContext} from 'react-router';
import {OutletContext} from '../../common/types';
import {TetrisGame} from './animation';
import {Columns, Rows, TetrisSettings} from './settings';

export function Tetris() {
	const {windowSize, settings, updateSettings} =
		useOutletContext<OutletContext<typeof TetrisSettings>>();
	const animationRef = useRef<number>(null);
	const settingsRef = useRef(settings.value);
	const [game, setGame] = useState<TetrisGame>();
	const [, setFrame] = useState(0);

	useEffect(() => updateSettings(TetrisSettings), []);

	useEffect(() => {
		settingsRef.current = settings.value;
	}, [settings.value]);

	useEffect(() => {
		if (settings.name !== TetrisSettings.name) return;
		setGame(new TetrisGame(settings.value.game.maxLevel, settings.value.game.speed));
	}, [settings.name]);

	useEffect(() => {
		if (!game) return;
		let lastTime = performance.now();
		const animate = (time: number) => {
			const delta = time - lastTime;
			lastTime = time;
			game.tick(delta, settingsRef.current.game.maxLevel, settingsRef.current.game.speed);
			setFrame(frame => frame + 1);
			animationRef.current = requestAnimationFrame(animate);
		};

		animationRef.current = requestAnimationFrame(animate);

		return () => cancelAnimationFrame(animationRef.current as number);
	}, [game]);

	if (settings.name !== TetrisSettings.name || !game) return null;

	const {color, constant} = settings.value;
	const {cellSize} = constant;
	const boardWidth = Columns * cellSize;
	const boardHeight = Rows * cellSize;
	const boardX = (windowSize.width - boardWidth) / 2;
	const boardY = (windowSize.height - boardHeight) / 2 + cellSize;

	const blocks: {x: number; y: number; fill: string; flashing?: boolean}[] = [];
	game.grid.forEach((row, rowIndex) => {
		row.forEach((fill, colIndex) => {
			if (!fill) return;
			blocks.push({
				x: boardX + colIndex * cellSize,
				y: boardY + rowIndex * cellSize,
				fill,
				flashing: game.clearingRows.includes(rowIndex),
			});
		});
	});

	if (game.current) {
		const displayRow = Math.min(
			game.current.row + game.fallProgress,
			game.current.landingRow,
		);
		for (const [c, r] of game.current.shape) {
			blocks.push({
				x: boardX + (game.current.col + c) * cellSize,
				y: boardY + (displayRow + r) * cellSize,
				fill: game.current.color,
			});
		}
	}

	return (
		<Layer>
			<Rect width={windowSize.width} height={windowSize.height} fill={color.background} />
			<Text
				text={`LEVEL ${game.level}   SCORE ${game.score}   LINES ${game.lines}`}
				x={boardX}
				y={Math.max(boardY - cellSize * 0.8, 8)}
				width={boardWidth}
				align='center'
				fontSize={Math.max(cellSize * 0.5, 14)}
				fontStyle='bold'
				fill='#ffffff'
			/>
			<Rect
				x={boardX}
				y={boardY}
				width={boardWidth}
				height={boardHeight}
				fill={color.board}
			/>
			{blocks.map((block, index) => (
				<Rect
					key={index}
					x={block.x}
					y={block.y}
					width={cellSize}
					height={cellSize}
					fill={block.flashing ? '#ffffff' : block.fill}
					stroke={darken(block.flashing ? '#ffffff' : block.fill, 0.3)}
					strokeWidth={1}
				/>
			))}
		</Layer>
	);
}
