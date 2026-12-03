import LaserGroup from '../Classes/LaserGroup';
import TurretLaserGroup from '../Classes/TurretLaserGroup';
import { ensureTrixelTextures } from '../Trixels/bake';
import { PixelLabel } from '../Trixels/label';
import { SKY_HEX } from '../Trixels/palette';
import { TrixelFacing } from '../Trixels/view';

import VirtualJoystick from 'phaser3-rex-plugins/plugins/virtualjoystick.js';

export default class FirstScene extends Phaser.Scene {

    spaceTile: Phaser.GameObjects.TileSprite;
    farTile: Phaser.GameObjects.TileSprite;
    trixelFacing: TrixelFacing = 'east';
    showedGameOver = false;
    boundingBoxGraphic: Phaser.GameObjects.Graphics;
    turretGroup: Phaser.Physics.Arcade.Group;
    levelValue: number;
    scoreValue: number;
    shipHeartHealth1: number;
    shipHeartHealth2: number;
    shipHeartHealth3: number;
    shipHeartHealth4: number;
    gameOverRect: Phaser.Geom.Rectangle;
    gameOverBg: Phaser.GameObjects.Graphics;
    gameOver: boolean;
    isFiring: boolean;
    shipStatus: string;
    heart1: Phaser.GameObjects.Sprite;
    heart2: Phaser.GameObjects.Sprite;
    heart3: Phaser.GameObjects.Sprite;
    heart4: Phaser.GameObjects.Sprite;

    ship: Phaser.GameObjects.Image;
    thruster: Phaser.GameObjects.Sprite;
    shipContainer: Phaser.GameObjects.Container;
    scoreTextLabel: PixelLabel;
    scoreText: PixelLabel;
    levelTextLabel: PixelLabel;
    levelText: PixelLabel;
    gameOverLabel: PixelLabel;
    laserTurretCollider: Phaser.Physics.Arcade.Collider;
    turretShipCollider: Phaser.Physics.Arcade.Collider;
    laser: Phaser.Types.Physics.Arcade.SpriteWithDynamicBody;
    laserSound: Phaser.Sound.BaseSound;
    camera: Phaser.Cameras.Scene2D.Camera;
    music: Phaser.Sound.BaseSound;
    inputKeys: Phaser.Input.Keyboard.Key[];
    laserGroup: LaserGroup;
    turretLaserGroup: TurretLaserGroup;
    heartCamera: Phaser.Cameras.Scene2D.Camera;
    lastCursorDirection: string;
    cursorDebugText: Phaser.GameObjects.Text;
    staticXJsPos: any;
    staticYJsPos: any;
    virtualJoystick: VirtualJoystick;
    cursorKeys: { space: Phaser.Input.Keyboard.Key; up: Phaser.Input.Keyboard.Key; down: Phaser.Input.Keyboard.Key; left: Phaser.Input.Keyboard.Key; right: Phaser.Input.Keyboard.Key; };
    joystickCursorKeys: { up: Phaser.Input.Keyboard.Key; down: Phaser.Input.Keyboard.Key; left: Phaser.Input.Keyboard.Key; right: Phaser.Input.Keyboard.Key; };

    constructor(config) {
        super(config);

        this.levelValue = 1;
        this.scoreValue = 0;
        this.shipStatus = 'a';
    }

    preload() {

        this.load.audio('overview', ['assets/Space-Heroes.m4a']);
        this.load.audio('laser', 'assets/laser5.wav');
        this.load.audio('explode', 'assets/explode.mp3');
        this.load.audio('shiphit', 'assets/shiphit.wav');

    }

    create() {
        this.showedGameOver = false;
        ensureTrixelTextures(this, this.trixelFacing);

        this.inputKeys = [
            this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE),
            this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.ENTER),
        ];

        //add the main camera
        this.camera = this.cameras.add();
        this.cameras.main.setBackgroundColor(SKY_HEX);
        this.camera.setBackgroundColor(SKY_HEX);

        this.cursorKeys = this.input.keyboard.createCursorKeys();

        //heart camera
        this.heartCamera = this.cameras.add(0, 0, 400, 50, false, 'hearts');

        // //add and play the main music
        this.music = this.sound.add('overview');

        //loop the music
        this.music.play({
            loop: true
        });

        this.farTile = this.add.tileSprite(0, 0, this.camera.width, this.camera.height, 'space');
        this.farTile.setOrigin(0, 0);
        this.farTile.setScrollFactor(0);

        this.spaceTile = this.add.tileSprite(0, 0, this.camera.width, this.camera.height, 'space-near');
        this.spaceTile.setOrigin(0, 0);
        this.spaceTile.setScrollFactor(0);

        this.scoreTextLabel = new PixelLabel(this, 36, this.camera.height - 78, 'SCORE', 2);
        this.scoreText = new PixelLabel(this, 36, this.camera.height - 50, this.scoreValue.toString(), 2);
        this.levelTextLabel = new PixelLabel(this, this.camera.width - 160, this.camera.height - 78, 'LEVEL', 2);
        this.levelText = new PixelLabel(this, this.camera.width - 160, this.camera.height - 50, this.levelValue.toString(), 2);

        //add bounding zone on map between ship and turrets
        this.boundingBoxGraphic = this.add.graphics({
            x: this.camera.width / 3,
            y: 0,
        });

        this.physics.add.existing(this.boundingBoxGraphic, true);
        if (this.boundingBoxGraphic.body instanceof Phaser.Physics.Arcade.StaticBody) {
            this.boundingBoxGraphic.body.setSize(100, this.camera.height);
            this.boundingBoxGraphic.body.setOffset(this.camera.width / 2.5, 0);
        }

        // Keep the ship and turrets in the playfield, clear of the hearts and the score.
        this.physics.world.setBounds(0, 96, this.camera.width, this.camera.height - 96 - 120);
        this.physics.world.setBoundsCollision(true, true, true, true);

        this.createTrixelAnims();


        //add turrets to scene, frameQuantity is number to spawn
        var turretsToSpawn = this.levelValue * 2;

        this.turretGroup = this.physics.add.group({ key: 'fturret', frameQuantity: turretsToSpawn });
        this.physics.world.enable(this.turretGroup); //enable physics on the turretGroup

        Phaser.Actions.Call(this.turretGroup.getChildren(), turret => {

            if (!(turret instanceof Phaser.Physics.Arcade.Sprite) || !(turret.body instanceof Phaser.Physics.Arcade.Body)) {
                return;
            }

            turret.body.setVelocity(Phaser.Math.Between(100, 375), Phaser.Math.Between(200, 300)).setBounce(1, 1).setCollideWorldBounds(true);
            const bodyWidth = Math.round(turret.width * 0.5);
            const bodyHeight = Math.round(turret.height * 0.45);
            turret.body.setSize(bodyWidth, bodyHeight);
            turret.body.setOffset((turret.width - bodyWidth) / 2, (turret.height - bodyHeight) / 2);

            //spawn the turrets offscreen and then have them move into frame
            turret.setY(-100);
            turret.setX(600);

            //add collider to turrets and boundary box
            this.physics.add.collider(turret, this.boundingBoxGraphic, this.hitBoundingBox, null, this);
        }, this);

        //create ship container
        this.ship = this.add.image(0, 0, 'ship');
        this.thruster = this.add.sprite(0, 0, 'thrusters');
        this.thruster.x = -Math.round((this.ship.width + this.thruster.width) / 2 - 16);
        this.thruster.y = Math.round(this.ship.height * 0.08);

        //create laser and turret laser groups
        this.laserSound = this.sound.add('laser');

        this.laserGroup = new LaserGroup(this);
        this.turretLaserGroup = new TurretLaserGroup(this);

        this.shipContainer = this.add.container(140, 220, [this.ship, this.thruster]);
        this.shipContainer.setSize(Math.round(this.ship.width * 0.7), Math.round(this.ship.height * 0.48));
        this.physics.world.enable(this.shipContainer); //enable physics on the shipContainer so we can move it around

        if (this.shipContainer.body instanceof Phaser.Physics.Arcade.Body) {
            this.shipContainer.body.setCollideWorldBounds(true);
        }

        //add collider for ship with boundary box
        this.physics.add.collider(this.shipContainer, this.boundingBoxGraphic, null, null, this);

        this.heart1 = this.add.sprite(0, 0, 'hearts', 0).setDepth(200).setScrollFactor(0);
        this.heart2 = this.add.sprite(0, 0, 'hearts', 0).setDepth(200).setScrollFactor(0);
        this.heart3 = this.add.sprite(0, 0, 'hearts', 0).setDepth(200).setScrollFactor(0);
        this.heart4 = this.add.sprite(0, 0, 'hearts', 0).setDepth(200).setScrollFactor(0);
        const heartStep = this.heart1.width + 8;
        this.heart4.setPosition(28 + this.heart1.width / 2, 36);
        this.heart3.setPosition(28 + this.heart1.width / 2 + heartStep, 36);
        this.heart2.setPosition(28 + this.heart1.width / 2 + heartStep * 2, 36);
        this.heart1.setPosition(28 + this.heart1.width / 2 + heartStep * 3, 36);

        //add ships's starting health TODO instead, add hearts as levels get harder or as a powerup
        if (this.levelValue == 1) {
            this.shipHeartHealth1 = 4;
            this.shipHeartHealth2 = 4;
            this.shipHeartHealth3 = 4;
            this.shipHeartHealth4 = 4;

            //add full heart indicators
            this.heart1.anims.play('heart-full');
            this.heart2.anims.play('heart-full');
            this.heart3.anims.play('heart-full');
            this.heart4.anims.play('heart-full');
        }
        else {
            //animate remaining hearts
            if (this.shipHeartHealth1 === 4) {
                this.heart1.anims.play('heart-full');
            }
            else if (this.shipHeartHealth1 === 3) {
                this.heart1.anims.play('heart-three-quarter');
            } else if (this.shipHeartHealth1 === 2) {
                this.heart1.anims.play('heart-half');
            } else if (this.shipHeartHealth1 === 1) {
                this.heart1.anims.play('heart-quarter');
            } else {
                this.heart1.destroy();
            }

            //animate remaining hearts
            if (this.shipHeartHealth2 === 4) {
                this.heart2.anims.play('heart-full');
            }
            else if (this.shipHeartHealth2 === 3) {
                this.heart2.anims.play('heart-three-quarter');
            } else if (this.shipHeartHealth2 === 2) {
                this.heart2.anims.play('heart-half');
            } else if (this.shipHeartHealth2 === 1) {
                this.heart2.anims.play('heart-quarter');
            } else {
                this.heart2.destroy();
            }

            //animate remaining hearts
            if (this.shipHeartHealth3 === 4) {
                this.heart3.anims.play('heart-full');
            }
            else if (this.shipHeartHealth3 === 3) {
                this.heart3.anims.play('heart-three-quarter');
            } else if (this.shipHeartHealth3 === 2) {
                this.heart3.anims.play('heart-half');
            } else if (this.shipHeartHealth3 === 1) {
                this.heart3.anims.play('heart-quarter');
            } else {
                this.heart3.destroy();
            }

            //animate remaining hearts
            if (this.shipHeartHealth4 === 4) {
                this.heart4.anims.play('heart-full');
            }
            else if (this.shipHeartHealth4 === 3) {
                this.heart4.anims.play('heart-three-quarter');
            } else if (this.shipHeartHealth4 === 2) {
                this.heart4.anims.play('heart-half');
            } else if (this.shipHeartHealth4 === 1) {
                this.heart4.anims.play('heart-quarter');
            } else {
                this.heart4.destroy();
            }
        }

        //create timers for the turret lasers
        this.time.addEvent({
            delay: 1200,
            callback: this.fireTurrets,
            callbackScope: this,
            loop: true
        });

        //set world bounds listener
        // this.physics.world.on('worldbounds', this.onWorldBounds);

        this.gameOverRect = new Phaser.Geom.Rectangle(0, 0, this.camera.width, this.camera.height);
        this.gameOverBg = this.add.graphics();
        this.gameOverBg.fillStyle(0x000000, 0);
        this.gameOverBg.fillRectShape(this.gameOverRect);

        //listen for click event
        this.input.on(Phaser.Input.Events.POINTER_UP, function(pointer){
            // console.log(pointer);
            this.isFiring = true;
        }, this);

        //virtualjoystick code
        const baseFrame = this.textures.get('base').get();
        const thumbFrame = this.textures.get('thumb').get();
        this.virtualJoystick = new VirtualJoystick(this, {
            x: 150,
            y: this.camera.height - 200,
            radius: 125,
            base: this.add.image(0, 0, 'base').setDisplaySize(baseFrame.width * 2, baseFrame.height * 2).setDepth(150),
            thumb: this.add.image(0, 0, 'thumb').setDisplaySize(thumbFrame.width * 2, thumbFrame.height * 2).setDepth(151),
            dir: '4dir',
            forceMin: 16,
            fixed: true,
            enable: true
        });

        this.joystickCursorKeys = this.virtualJoystick.createCursorKeys();
    }

    update() {

        if (this.gameOver) { //turrets win, show game over menu and restart scene

            if (this.shipStatus == 'd') {
                if (!this.showedGameOver) {
                    this.gameOverLabel = new PixelLabel(this, 48, this.camera.height - 280, 'GAME OVER! TAP OR PRESS SPACE TO PLAY AGAIN.', 2);
                    this.showedGameOver = true;
                }

                if (this.cursorKeys.space.isDown || this.isFiring) {
                    this.gameOver = false;
                    this.levelValue = 1;
                    this.scoreValue = 0;
                    this.shipStatus = 'a'
                    this.scene.restart();
                }
            }
            else { //no more turrets, player wins, advance level and reset gameOver flag, reset scene
                this.gameOver = false;
                this.levelValue++;
                this.scene.restart();
            }

        }
        else { //continue animating the ship

             // Loop over all keys
             this.inputKeys.forEach(key => {
                // If key was just pressed down, shoot the laser. We use JustDown to make sure this only fires once.
                if (Phaser.Input.Keyboard.JustDown(key) && !this.isFiring) {
                    this.shootLaser();
                }
            });

            //handle pointer events
            if(this.isFiring){
                this.shootLaser();
                this.isFiring = false;
            }

             // Handle the player moving
            if (this.cursorKeys.up.isDown || this.joystickCursorKeys.up.isDown) {
                if (this.shipContainer.body instanceof Phaser.Physics.Arcade.Body) {
                    this.shipContainer.body.setVelocityY(-400);
                }
            } else if (this.cursorKeys.down.isDown || this.joystickCursorKeys.down.isDown) {
                if (this.shipContainer.body instanceof Phaser.Physics.Arcade.Body) {
                    this.shipContainer.body.setVelocityY(400);
                }
            } else if (this.cursorKeys.left.isDown || this.joystickCursorKeys.left.isDown) {
                if (this.shipContainer.body instanceof Phaser.Physics.Arcade.Body) {
                    this.shipContainer.body.setVelocityX(-400);
                }
            } else if (this.cursorKeys.right.isDown || this.joystickCursorKeys.right.isDown) {
                if (this.shipContainer.body instanceof Phaser.Physics.Arcade.Body) {
                    this.shipContainer.body.setVelocityX(400);
                }
            } else {
                if (this.shipContainer.body instanceof Phaser.Physics.Arcade.Body) {
                    this.shipContainer.body.setVelocityY(0);
                    this.shipContainer.body.setVelocityX(0);
                }
            }

            //animate turrets
            Phaser.Actions.Call(this.turretGroup.getChildren(), turret => {
                if (turret instanceof Phaser.Physics.Arcade.Sprite) {
                    turret.anims.play('turret', true);
                }
            }, this);

            //animate the thruster
            this.thruster.anims.play('thrust', true);
            this.farTile.tilePositionX += 1;
            this.spaceTile.tilePositionX += 5;
        }


    }

    shootLaser() {
        this.laserGroup.fireLaser(this.shipContainer.x + this.ship.width * 0.46, this.shipContainer.y + this.ship.height * 0.04);
        this.laserTurretCollider = this.physics.add.collider(this.laserGroup.getFirstDead(false), this.turretGroup, this.hitTurret, null, this);
        this.laserSound.play();
    }

    hitBoundingBox(enemy) {
        // console.log(enemy);
        if (enemy.body.touching.left) {
            enemy.body.velocity.x = 300;
        } else if (enemy.body.touching.right) {
            enemy.body.velocity.x = -300;
        } else if (enemy.body.touching.up) {
            enemy.body.velocity.y = 300;
        } else if (enemy.body.touching.down) {
            enemy.body.velocity.y = -300;
        }
    }

    hitTurret(laser, turret) {
        this.scoreValue += 100; //turrets are worth 100 pts TODO make variable based on level(?)
        this.scoreText.setText(this.scoreValue.toString());

        var explodeSound = this.sound.add('explode');
        explodeSound.play();

        this.physics.world.removeCollider(this.laserTurretCollider);
        laser.setVelocityX(0);

        laser.anims.play('explode', true);
        turret.destroy(); //destroy turret

        //destroy the laser after animating
        laser.once(Phaser.Animations.Events.ANIMATION_COMPLETE, () => {
            laser.destroy();
        })

        if (this.turretGroup.getChildren().length === 0) {
            this.gameOver = true; //game ends if we are out of turrets
        }
    }

    fireTurrets() {

        Phaser.Actions.Call(this.turretGroup.getChildren(), turret => {
            //add turret laser fire
            if (turret instanceof Phaser.Physics.Arcade.Sprite) {
                this.turretLaserGroup.fireLaser(turret.x - turret.width * 0.42, turret.y);
                this.laserTurretCollider = this.physics.add.collider(this.turretLaserGroup.getFirstDead(false), this.shipContainer, this.hitShip, null, this);
            }
        }, this);
    }

    hitShip(turretLaser, shipContainer) {

        var shipHitSound = this.sound.add('shiphit');
        shipHitSound.play();
        this.heartCamera.shake();

        turretLaser.body.setVelocityX(0);

        turretLaser.anims.play('explode', true);
        turretLaser.body.destroy();

        this.physics.world.removeCollider(this.turretShipCollider);

        this.shipStatus = this.shipLifeHandler();

        if (this.shipStatus == 'd') {
            shipContainer.destroy();
            this.gameOver = true;
        }
    }

    shipLifeHandler() {

        if (this.shipHeartHealth1 !== 0) {

            this.shipHeartHealth1--; //decrease this heart

            //animate this heart
            if (this.shipHeartHealth1 === 3) {
                this.heart1.anims.play('heart-three-quarter');
            } else if (this.shipHeartHealth1 === 2) {
                this.heart1.anims.play('heart-half');
            } else if (this.shipHeartHealth1 === 1) {
                this.heart1.anims.play('heart-quarter');
            } else if (this.shipHeartHealth1 === 0) {
                this.heart1.destroy();
            }

            return 'a';
        }
        else if (this.shipHeartHealth2 !== 0) {

            this.shipHeartHealth2--; //decrease this heart

            //animate this heart
            if (this.shipHeartHealth2 === 3) {
                this.heart2.anims.play('heart-three-quarter');
            } else if (this.shipHeartHealth2 === 2) {
                this.heart2.anims.play('heart-half');
            } else if (this.shipHeartHealth2 === 1) {
                this.heart2.anims.play('heart-quarter');
            } else if (this.shipHeartHealth2 === 0) {
                this.heart2.destroy();
            }

            return 'a';
        }
        else if (this.shipHeartHealth3 !== 0) {

            this.shipHeartHealth3--; //decrease this heart

            //animate this heart
            if (this.shipHeartHealth3 === 3) {
                this.heart3.anims.play('heart-three-quarter');
            } else if (this.shipHeartHealth3 === 2) {
                this.heart3.anims.play('heart-half');
            } else if (this.shipHeartHealth3 === 1) {
                this.heart3.anims.play('heart-quarter');
            } else if (this.shipHeartHealth3 === 0) {
                this.heart3.destroy();
            }

            return 'a';
        }
        else {

            this.shipHeartHealth4--; //decrease this heart

            //animate this heart
            if (this.shipHeartHealth4 === 3) {
                this.heart4.anims.play('heart-three-quarter');
            } else if (this.shipHeartHealth4 === 2) {
                this.heart4.anims.play('heart-half');
            } else if (this.shipHeartHealth4 === 1) {
                this.heart4.anims.play('heart-quarter');
            } else if (this.shipHeartHealth4 === 0) {
                this.heart4.destroy();
                return 'd'; //signal we are out of hearts
            }

            return 'a';
        }
    }

    createTrixelAnims() {
        if (this.anims.exists('thrust')) {
            return;
        }

        this.anims.create({
            key: 'thrust',
            frames: this.anims.generateFrameNumbers('thrusters', { start: 0, end: 3 }),
            frameRate: 10,
            repeat: -1
        });

        this.anims.create({
            key: 'laser',
            frames: this.anims.generateFrameNumbers('laser', { start: 0, end: 3 }),
            frameRate: 8,
            repeat: -1
        });

        this.anims.create({
            key: 'turretLaser',
            frames: this.anims.generateFrameNumbers('turretLaser', { start: 0, end: 3 }),
            frameRate: 10,
            repeat: -1
        });

        this.anims.create({
            key: 'turret',
            frames: this.anims.generateFrameNumbers('fturret', { start: 0, end: 2 }),
            frameRate: 8,
            repeat: -1
        });

        this.anims.create({
            key: 'explode',
            frames: this.anims.generateFrameNumbers('explosion', { start: 0, end: 7 }),
            frameRate: 16,
            repeat: 0,
        });

        this.anims.create({
            key: 'heart-full',
            frames: this.anims.generateFrameNumbers('hearts', { start: 0, end: 0 }),
            frameRate: 10,
            repeat: 0,
        });

        this.anims.create({
            key: 'heart-three-quarter',
            frames: this.anims.generateFrameNumbers('hearts', { start: 1, end: 1 }),
            frameRate: 10,
            repeat: 0,
        });

        this.anims.create({
            key: 'heart-half',
            frames: this.anims.generateFrameNumbers('hearts', { start: 2, end: 2 }),
            frameRate: 10,
            repeat: 0,
        });

        this.anims.create({
            key: 'heart-quarter',
            frames: this.anims.generateFrameNumbers('hearts', { start: 3, end: 3 }),
            frameRate: 10,
            repeat: 0,
        });
    }
}