<?php

namespace Database\Seeders;

use App\Models\Statistic;
use Illuminate\Database\Seeder;

class StatisticSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        $statistics = [
            [
                'value' => '8',
                'name' => 'Lorem ipsum dolor sit',
                'description' => 'Lorem ipsum dolor sit',
                'type' => 'counter',
                'order_index' => 1,
                'visible' => true,
                'status' => true,
            ],
            [
                'value' => '+5',
                'name' => 'Lorem ipsum dolor sit',
                'description' => 'Lorem ipsum dolor sit',
                'type' => 'counter',
                'order_index' => 2,
                'visible' => true,
                'status' => true,
            ],
            [
                'value' => '+120',
                'name' => 'Lorem ipsum dolor sit',
                'description' => 'Lorem ipsum dolor sit',
                'type' => 'counter',
                'order_index' => 3,
                'visible' => true,
                'status' => true,
            ],
            [
                'value' => '50m',
                'name' => 'Lorem ipsum dolor sit',
                'description' => 'Lorem ipsum dolor sit',
                'type' => 'counter',
                'order_index' => 4,
                'visible' => true,
                'status' => true,
            ],
            [
                'value' => '25+',
                'name' => 'Sistemas eficientes',
                'description' => 'Confían en nuestros sistemas de calefacción eficiente, entre hoteles, restaurantes y proyectos residenciales.',
                'type' => 'card_gold',
                'order_index' => 5,
                'visible' => true,
                'status' => true,
            ],
            [
                'value' => '10',
                'name' => 'Años llevando confort',
                'description' => 'Llevando confort a hogares y negocios en el Perú.',
                'type' => 'card_dark',
                'order_index' => 6,
                'visible' => true,
                'status' => true,
            ],
        ];

        foreach ($statistics as $stat) {
            Statistic::updateOrCreate(
                ['value' => $stat['value'], 'type' => $stat['type']],
                $stat
            );
        }
    }
}

