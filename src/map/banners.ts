/** City banners: the city's name and the number of species recorded in its county. */
import type { Places } from "../data";
import type { CountyStats } from "../stats";
import type { View } from "./camera";
import { projection } from "./projection";
import type { Box } from "./render";

export function createBanners(places: Places, counties: CountyStats[]) {
  const cities = places.places.map(([name, lon, lat, population, county]) => {
    const [x, y] = projection([lon, lat])!;
    return { name, x, y, population, county };
  });
  let boxes: { box: Box; county: number }[] = [];

  function draw(ctx: CanvasRenderingContext2D, { x, y, k }: View, width: number, height: number, zoom: number): Box[] {
    // Smaller cities join as you zoom in; larger ones claim space first.
    // A narrow screen has less room, so it waits longer before adding cities.
    const room = zoom * Math.min(1, width / 1000);
    const smallest = room < 0.6 ? 60000 : room < 1.5 ? 25000 : room < 2.5 ? 12000 : room < 4.5 ? 4000 : 0;
    boxes = [];
    ctx.textBaseline = "middle";
    ctx.font = '600 11px "Segoe UI", system-ui, sans-serif';
    ctx.lineWidth = 1;
    for (const city of cities) {
      if (city.population < smallest) break;
      const sx = (city.x - x) * k + width / 2;
      const sy = (city.y - y) * k + height / 2;
      if (sx < -80 || sx > width + 80 || sy < -20 || sy > height + 40) continue;
      const count = counties[city.county].species;
      const textWidth = ctx.measureText(city.name).width;
      const w = textWidth + 32;
      const box: Box = [sx - w / 2, sy - 26, sx + w / 2, sy - 8];
      if (boxes.some(({ box: b }) => box[0] < b[2] + 3 && box[2] > b[0] - 3 && box[1] < b[3] + 6 && box[3] > b[1] - 6))
        continue;
      boxes.push({ box, county: city.county });

      // Pole, flag and the count badge.
      ctx.strokeStyle = "#e6c877";
      ctx.beginPath();
      ctx.moveTo(sx, sy - 8);
      ctx.lineTo(sx, sy);
      ctx.stroke();
      ctx.fillStyle = "#e6c877";
      ctx.beginPath();
      ctx.arc(sx, sy, 2.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "rgba(14, 22, 40, 0.94)";
      ctx.beginPath();
      ctx.roundRect(box[0], box[1], w, 18, 3);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#e6c877";
      ctx.beginPath();
      ctx.roundRect(box[2] - 19, box[1] + 2, 17, 14, 2);
      ctx.fill();
      ctx.fillStyle = "#efe8d6";
      ctx.textAlign = "left";
      ctx.fillText(city.name, box[0] + 6, box[1] + 9.5);
      ctx.fillStyle = "#0b1220";
      ctx.textAlign = "center";
      ctx.fillText(String(count), box[2] - 10.5, box[1] + 9.5);
    }
    return boxes.map((b) => b.box);
  }

  /** The county of the banner at a screen point, if any. */
  const hit = (sx: number, sy: number) => {
    const slack = matchMedia("(pointer: coarse)").matches ? 8 : 0; // fingers are blunt
    return boxes.find(
      ({ box: [x0, y0, x1, y1] }) => sx >= x0 - slack && sx <= x1 + slack && sy >= y0 - slack && sy <= y1 + slack,
    )?.county;
  };

  return { cities, draw, hit };
}
