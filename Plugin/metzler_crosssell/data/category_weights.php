<?php

declare(strict_types=1);

/**
 * Kategorie-Gewichte (= CAT_WEIGHT) und GENERAL-Backfill-Markierung.
 * Seed-Vorgabe; im Backend (Regel-Maske) feinjustierbar.
 *
 *   weight   : höher = im Round-Robin früher bedient
 *   general  : true  = Artikel dieser Kategorie dienen als kategorieübergreifender
 *                      Auffüll-Pool (wie GENERAL im Prototyp: Sicherheit/Kameras)
 */
return [
    'sprechanlage'      => ['weight' => 3, 'general' => false],
    'innenstation'      => ['weight' => 2, 'general' => false],
    'briefkasten'       => ['weight' => 2, 'general' => false],
    'tuerklingel'       => ['weight' => 2, 'general' => false],
    'paketbox'          => ['weight' => 2, 'general' => false],
    'muelltonnenbox'    => ['weight' => 1, 'general' => false],
    'aussenleuchten'    => ['weight' => 1, 'general' => false],
    'hausnummern'       => ['weight' => 1, 'general' => false],
    'sicherheitstechnik'=> ['weight' => 1, 'general' => true],  // Backfill-Pool
    'sonstige'          => ['weight' => 1, 'general' => false],
];
