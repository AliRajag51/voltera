import Image from "next/image";
import Link from "next/link";
import { ArrowDown } from "lucide-react";
import { Lights } from "@/app/home-preview/Christmas";
import BogoEnds from "@/components/sales/BogoEnds";
import styles from "./christmas-bogo.module.css";

/*
 * The sales page's BOGO panel in Christmas dress: the same words and deals, on
 * pine green, with the two vials standing in the snow on either side of the tree.
 */

const VIAL = "/pngs/vials/vls-3rt.png";

const deals = [
  { add: 1, take: 2 },
  { add: 3, take: 6 },
  { add: 5, take: 10 },
];

export default function ChristmasBogo() {
  return (
    <div className={styles.panel}>
      <div className={styles.offer}>
        <Lights />
        <p className={styles.kicker}>
          <BogoEnds fallback="Limited time offer">Limited time offer · Ends Dec 31, 11:59 PM PT</BogoEnds>
        </p>
        <h1>
          <span>Buy 1,</span>
          <span>
            Get 1 <b>Free.</b>
          </span>
        </h1>
        <p className={styles.lead}>
          Every eligible item you add comes with a matching one free. It appears in your cart automatically.
          No code needed.
        </p>
        <Link href="#sale-products" className={`${styles.button} snow-cap`}>
          Shop the offer
          <ArrowDown size={18} aria-hidden="true" />
        </Link>
        <p className={styles.small}>
          Daily Drop items and Research Supplies excluded. Free item matches the item and strength added. Research use
          only.
        </p>
      </div>

      <div role="img" aria-label="Two vials side by side, the second one free" className={styles.scene}>
        <Image src="/assets-v/snow-scene.webp" alt="" width={2880} height={700} sizes="1400px" className={styles.snow} />
        <Image src="/assets-v/christmas-tree.webp" alt="" width={560} height={840} sizes="340px" className={styles.tree} />
        <Image src={VIAL} alt="" width={444} height={916} sizes="190px" priority className={`${styles.vial} ${styles.paid}`} />
        <Image src={VIAL} alt="" width={444} height={916} sizes="190px" priority className={`${styles.vial} ${styles.free}`} />
        <span className={styles.plus}>+</span>
        <span className={styles.badge}>FREE</span>
        <Image src="/assets-v/snow-bank.webp" alt="" width={1400} height={220} sizes="760px" className={styles.bank} />
      </div>

      <ul className={styles.deals}>
        {deals.map(({ add, take }) => (
          <li key={take}>
            <b>Add {add}</b> <span>take home {take}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
